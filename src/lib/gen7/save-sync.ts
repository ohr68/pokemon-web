import type { GameConnection } from '@/lib/game-connection.ts'
import { KALOS_BADGES } from '@/lib/gen3/badges.ts'
import { backUpSave, levelFromExperience, recordCatch, type SyncProgress, type SyncResult } from '@/lib/gen3/save-sync.ts'
import { pokehubApi } from '@/lib/pokehub-api.ts'
import { isFromOtherConsoleGame, readConsoleGameSave, type ConsoleSave } from './save-games.ts'
import type { Gen7Pokemon } from './save-reader.ts'

interface GrowthData {
  species: Array<{ speciesId: number, name: string, growthRate: string | null }>
  growthRates: Record<string, number[]>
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
 * Records the Pokémon in a 3DS game's save (Gen 6 or 7) on PokeHub, like a GBA sync: the save is
 * backed up, each Pokémon is recorded by its catch key (so uploading again never duplicates one),
 * and the game's numbers are reported. Kalos's gym badges are reported too; Alola has trials
 * instead, so Sun and Moon report none.
 */
export async function syncGen7Save (
  game: GameConnection,
  saveFile: ArrayBuffer,
  onProgress: (progress: SyncProgress) => void
): Promise<SyncResult> {
  const save = readConsoleGameSave(game.slug, saveFile)

  // Read first, so only a real Gen 7 save gets backed up.
  const backup = await backUpSave(game, saveFile)

  // Kalos's gyms, reported like a GBA game's; Alola has trials instead, so nothing for Gen 7.
  const earnedBadges = 'badges' in save ? KALOS_BADGES.filter((_, i) => save.badges[i]) : null
  if (earnedBadges) {
    await game.api.put('game/save/badges', { totalBadges: KALOS_BADGES.length, badges: earnedBadges })
  }

  const [{ data: growth }, { data: before }] = await Promise.all([
    pokehubApi.get<GrowthData>('pokedex/species/growth'),
    game.api.get<{ pokemon: Array<{ id: string }> }>('game/save')
  ])

  const speciesById = new Map(growth.species.map((s) => [s.speciesId, s]))
  const alreadyThere = new Set(before.pokemon.map((p) => p.id))

  const catches = save.pokemon.flatMap((pokemon) => {
    const species = speciesById.get(pokemon.species)
    if (!species) return []

    return [{
      pokemon,
      body: {
        speciesId: species.speciesId,
        level: pokemon.level ?? levelFromExperience(pokemon.experience, growth.growthRates[species.growthRate ?? '']),
        isShiny: pokemon.isShiny,
        catchKey: gen7CatchKeyFor(pokemon),
        nickname: pokemon.nickname,
        fromOtherGame: isFromOtherConsoleGame(game.slug, pokemon)
      }
    }]
  })

  let added = 0
  let done = 0
  const recorded: typeof catches = []
  onProgress({ done, total: catches.length })

  for (let i = 0; i < catches.length; i += PARALLEL_CATCHES) {
    const batch = catches.slice(i, i + PARALLEL_CATCHES)
    const ids = await Promise.all(batch.map(({ body }) => recordCatch(game, body)))

    batch.forEach((entry, j) => { if (ids[j] !== null) recorded.push(entry) })
    added += ids.filter((id) => id !== null && !alreadyThere.has(id)).length
    done += ids.length
    onProgress({ done, total: catches.length })
  }

  const presentCatchKeys = catches.map((c) => c.body.catchKey)
  const detailsSynced = await syncDetails(game, save, recorded)
  // Pokémon PokeHub has in this save that the save no longer holds; nothing is removed here.
  const leftGame = presentCatchKeys.length === 0
    ? []
    : (await game.api.post<LeftGameResponse[]>('game/save/reconcile', { presentCatchKeys, dryRun: true })).data

  return {
    backup,
    badges: earnedBadges?.length ?? null,
    found: save.pokemon.length,
    added,
    alreadySynced: recorded.length - added,
    skipped: save.skipped + (save.pokemon.length - catches.length),
    fromOtherGame: catches.length - recorded.length,
    leftGame: leftGame.map((p) => ({ ...p, speciesName: speciesById.get(p.speciesId)?.name ?? `#${p.speciesId}` })),
    presentCatchKeys,
    detailsSynced
  }
}

// Levels and battle data, then the game's numbers: failing here shouldn't fail the sync.
async function syncDetails (game: GameConnection, save: ConsoleSave, recorded: Array<{ pokemon: Gen7Pokemon, body: { catchKey: string, level: number } }>): Promise<boolean> {
  try {
    await game.api.put('game/save/battle-data', {
      pokemon: recorded.map(({ pokemon, body }) => ({ catchKey: body.catchKey, level: body.level, data: battleDataOf(pokemon) }))
    })

    // A Pokédex that didn't read as documented isn't reported as zero.
    if (!save.pokedex) return false

    await game.api.put('game/save/stats', {
      playTimeSeconds: save.playTimeSeconds,
      money: save.money,
      pokedexSeen: save.pokedex.seen,
      pokedexOwned: save.pokedex.owned,
      counters: {}
    })
    return true
  } catch {
    return false
  }
}

function battleDataOf (pokemon: Gen7Pokemon) {
  return {
    nature: pokemon.nature,
    // PokeHub keeps slot 0 or 1; the hidden ability (4) is kept as the first slot for now.
    abilitySlot: pokemon.abilityNumber === 2 ? 1 : 0,
    heldItemId: pokemon.heldItemId,
    // X to Ultra Moon number items the same way.
    heldItemNumbering: 'modern',
    friendship: pokemon.friendship,
    moves: pokemon.moves,
    ivs: pokemon.ivs,
    evs: pokemon.evs,
    stats: null
  }
}

/**
 * How PokeHub knows a Gen 6 or 7 Pokémon: its encryption constant and personality value, which it
 * keeps when it moves from X to Moon through Pokémon Bank. ("gen7" is kept for the keys already
 * recorded.)
 */
export function gen7CatchKeyFor (pokemon: { encryptionConstant: number, personality: number }): string {
  return `gen7-${hex(pokemon.encryptionConstant)}-${hex(pokemon.personality)}`
}

function hex (value: number) {
  return (value >>> 0).toString(16).padStart(8, '0')
}
