import { isAxiosError } from 'axios'
import type { GameConnection } from '@/lib/game-connection.ts'
import { pokehubApi } from '@/lib/pokehub-api.ts'
import { readGameStats } from './game-stats.ts'
import { isFromOtherGame, readGameSave, saveFamilyOf } from './save-games.ts'
import type { Gen3Pokemon, Gen3Save } from './save-reader.ts'

export interface Gen3Species {
  gen3Index: number
  speciesId: number
  name: string
  growthRate: string | null
  // In the order the species learns them in FireRed/LeafGreen.
  levelUpMoves: Array<{ level: number, moveId: number }>
}

export interface Gen3Data {
  species: Gen3Species[]
  growthRates: Record<string, number[]>
  moves: Array<{ id: number, name: string, pp: number }>
  // Each item's number in Gen 3 games and in X to Ultra Moon; neither is PokéAPI's id.
  items: Array<{ id: number, name: string, gen3Index: number | null, modernIndex: number | null }>
}

interface PlayerSave {
  pokemon: Array<{ id: string }>
}

export interface SyncProgress {
  done: number
  total: number
}

export interface LeftGamePokemon {
  id: string
  speciesId: number
  speciesName: string
  nickname: string | null
  level: number
  isShiny: boolean
}

export interface SaveBackup {
  uploadedOnUtc: string
  // False when this exact save was already backed up.
  isNew: boolean
}

export interface SyncResult {
  // The save file itself, kept on PokeHub so it survives the browser losing it.
  backup: SaveBackup
  // Gym badges earned in the game; null for a game without gyms (Alola's trials).
  badges: number | null
  // Pokémon found in the party and boxes.
  found: number
  added: number
  alreadySynced: number
  // Eggs and corrupted entries, plus species PokeHub couldn't match.
  skipped: number
  // Caught in another game and never moved into this one through PokeHub, so not recorded.
  fromOtherGame: number
  // Pokémon synced before that are no longer in the game; removed only after confirmation.
  leftGame: LeftGamePokemon[]
  // Every catch key in the game now, to confirm the removal with.
  presentCatchKeys: string[]
  // False when the Pokémon synced but their battle data or the game's stats didn't.
  detailsSynced: boolean
}

interface LeftGameResponse {
  id: string
  speciesId: number
  nickname: string | null
  level: number
  isShiny: boolean
}

// Sends at most this many catches at once.
const PARALLEL_CATCHES = 4

/**
 * Reads the party and PC boxes from a Gen 3 save and records each Pokémon in the player's save
 * for that game on PokeHub. Every Gen 3 Pokémon is identified by its personality value and
 * original trainer id, used as the catch key, so syncing again never creates duplicates.
 */
export async function syncGameSave (
  game: GameConnection,
  saveFile: ArrayBuffer,
  onProgress: (progress: SyncProgress) => void
): Promise<SyncResult> {
  const save = readGameSave(game.slug, saveFile)

  // Read first, so only a real Gen 3 save gets backed up.
  const backup = await backUpSave(game, saveFile)

  // Every badge earned so far; PokeHub records the new ones on the trainer's page.
  const regionBadges = save.layout.badges
  const earnedBadges = regionBadges.filter((_, i) => save.badges[i])
  await game.api.put('game/save/badges', { totalBadges: regionBadges.length, badges: earnedBadges })

  const [{ data: gen3 }, { data: before }] = await Promise.all([
    pokehubApi.get<Gen3Data>('pokedex/species/gen3'),
    game.api.get<PlayerSave>('game/save')
  ])

  const speciesByIndex = new Map(gen3.species.map((s) => [s.gen3Index, s]))
  const alreadyThere = new Set(before.pokemon.map((p) => p.id))

  const catches = save.pokemon.flatMap((pokemon) => {
    const species = speciesByIndex.get(pokemon.gen3Species)
    if (!species) return []

    return [{
      speciesId: species.speciesId,
      level: pokemon.level ?? levelFromExperience(pokemon.experience, gen3.growthRates[species.growthRate ?? '']),
      isShiny: pokemon.isShiny,
      catchKey: catchKeyFor(pokemon),
      nickname: nicknameFor(pokemon, species.name),
      fromOtherGame: isFromOtherGame(game.slug, pokemon)
    }]
  })

  let added = 0
  let done = 0
  const recorded: typeof catches = []
  onProgress({ done, total: catches.length })

  for (let i = 0; i < catches.length; i += PARALLEL_CATCHES) {
    const batch = catches.slice(i, i + PARALLEL_CATCHES)
    const ids = await Promise.all(batch.map((body) => recordCatch(game, body)))

    batch.forEach((body, j) => { if (ids[j] !== null) recorded.push(body) })
    added += ids.filter((id) => id !== null && !alreadyThere.has(id)).length
    done += ids.length
    onProgress({ done, total: catches.length })
  }

  // Mirror: a dry run lists Pokémon PokeHub still has in the game's save that are no longer
  // in the game (released or traded away there). Nothing is removed until confirmed.
  const presentCatchKeys = catches.map((c) => c.catchKey)
  const detailsSynced = await syncDetails(game, saveFile, save, new Map(recorded.map((c) => [c.catchKey, c.level])))
  const leftGame = presentCatchKeys.length === 0
    ? []
    : (await game.api.post<LeftGameResponse[]>('game/save/reconcile', { presentCatchKeys, dryRun: true })).data

  const nameById = new Map(gen3.species.map((s) => [s.speciesId, s.name]))

  return {
    backup,
    badges: earnedBadges.length,
    found: save.pokemon.length,
    added,
    alreadySynced: recorded.length - added,
    skipped: save.skipped + (save.pokemon.length - catches.length),
    fromOtherGame: catches.length - recorded.length,
    leftGame: leftGame.map((p) => ({ ...p, speciesName: nameById.get(p.speciesId) ?? `#${p.speciesId}` })),
    presentCatchKeys,
    detailsSynced
  }
}

interface CatchBody {
  speciesId: number
  level: number
  isShiny: boolean
  catchKey: string
  nickname: string | null
  fromOtherGame: boolean
}

/**
 * Records the Pokémon in the game's save on PokeHub and returns its id, or null when PokeHub
 * refused it for being caught in another game.
 */
export async function recordCatch (game: GameConnection, body: CatchBody): Promise<string | null> {
  try {
    const { data: id } = await game.api.post<string>('game/save/pokemon', body)
    return id
  } catch (error) {
    if (isFromOtherGameRefusal(error)) return null
    throw error
  }
}

export function isFromOtherGameRefusal (error: unknown) {
  return isAxiosError<{ title?: string }>(error) && error.response?.status === 409 && error.response.data?.title === 'Pokemon.FromOtherGame'
}

// Extras on top of the Pokémon themselves: failing here shouldn't fail the sync.
async function syncDetails (game: GameConnection, saveFile: ArrayBuffer, save: Gen3Save, levels: Map<string, number>): Promise<boolean> {
  try {
    await game.api.put('game/save/battle-data', {
      pokemon: save.pokemon.flatMap((p) => {
        const catchKey = catchKeyFor(p)
        const level = levels.get(catchKey)
        return level === undefined ? [] : [{ catchKey, level, data: { ...p.battle, heldItemNumbering: 'gen3' } }]
      })
    })
    await game.api.put('game/save/stats', readGameStats(saveFile, saveFamilyOf(game.slug)))
    return true
  } catch {
    return false
  }
}

/**
 * Stores the save file, byte for byte, as a backup on PokeHub.
 */
export async function backUpSave (game: GameConnection, saveFile: ArrayBuffer, label?: string): Promise<SaveBackup> {
  const form = new FormData()
  form.append('file', new Blob([saveFile], { type: 'application/octet-stream' }), `${game.slug}.sav`)
  // Where it came from, when it isn't a sync (an imported file, say).
  if (label) form.append('label', label.slice(0, 100))

  const { data } = await game.api.post<SaveBackup>('game/save/files', form)

  return data
}

export interface SaveFileBackup {
  id: string
  sizeBytes: number
  sha256: string
  uploadedOnUtc: string
  label: string | null
}

/**
 * The player's save file backups on PokeHub, newest first.
 */
export async function listBackups (game: GameConnection): Promise<SaveFileBackup[]> {
  const { data } = await game.api.get<SaveFileBackup[]>('game/save/files')

  return data
}

/**
 * A backup's bytes, exactly as they were uploaded.
 */
export async function downloadBackup (game: GameConnection, id: string): Promise<ArrayBuffer> {
  const { data } = await game.api.get<ArrayBuffer>(`game/save/files/${id}/content`, { responseType: 'arraybuffer' })

  return data
}

/**
 * Puts Pokémon that are no longer in the save back in line to be delivered, for when an older
 * save was restored. PokeHub refuses any that are still in the save.
 */
export async function redeliverLeftGame (game: GameConnection, pokemonIds: string[], presentCatchKeys: string[]): Promise<void> {
  await game.api.post('game/save/redeliveries', { pokemonIds, presentCatchKeys })
}

/**
 * Removes from PokeHub the Pokémon that left the game, after the player confirmed the dry run.
 */
export async function removeLeftGame (game: GameConnection, presentCatchKeys: string[]): Promise<number> {
  const { data } = await game.api.post<LeftGameResponse[]>('game/save/reconcile', { presentCatchKeys, dryRun: false })

  return data.length
}

/** How PokeHub knows a Gen 3 Pokémon: its personality value and original trainer id. */
export function catchKeyFor (pokemon: { personality: number, originalTrainerId: number }): string {
  return `gen3-${hex(pokemon.personality)}-${hex(pokemon.originalTrainerId)}`
}

// Box Pokémon only store experience: the level is the highest one whose threshold it reached.
export function levelFromExperience (experience: number, table: number[] | undefined): number {
  if (!table) return 1

  let level = 1
  table.forEach((needed, index) => {
    if (experience >= needed) level = index + 1
  })

  return level
}

// A Pokémon without a nickname carries its species name in capitals (BULBASAUR); only real
// nicknames are kept. Compared on letters alone, so NIDORAN♀ matches nidoran-f.
export function nicknameFor (pokemon: Gen3Pokemon, speciesName: string): string | null {
  const letters = (text: string) => text.toUpperCase().replace(/[^A-Z]/g, '')
  const nickname = letters(pokemon.nickname)

  return nickname === '' || letters(speciesName).startsWith(nickname) ? null : pokemon.nickname
}

function hex (value: number) {
  return (value >>> 0).toString(16).padStart(8, '0')
}
