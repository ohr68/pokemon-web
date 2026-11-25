import type { GameConnection } from '@/lib/game-connection.ts'
import { backUpSave, levelFromExperience, recordCatch, type SyncProgress, type SyncResult } from '@/lib/gen3/save-sync.ts'
import { pokehubApi } from '@/lib/pokehub-api.ts'
import { isFromOtherGen7Game, readGen7GameSave } from './save-games.ts'
import type { Gen7Pokemon, Gen7Save } from './save-reader.ts'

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
 * Records the Pokémon in an uploaded Gen 7 save on PokeHub, like a GBA sync: the save is backed
 * up, each Pokémon is recorded by its catch key (so uploading again never duplicates one), and
 * the game's numbers are reported. Alola has trials instead of gym badges, so none are reported.
 */
export async function syncGen7Save (
  game: GameConnection,
  saveFile: ArrayBuffer,
  onProgress: (progress: SyncProgress) => void
): Promise<SyncResult> {
  const save = readGen7GameSave(game.slug, saveFile)

  // Read first, so only a real Gen 7 save gets backed up.
  const backup = await backUpSave(game, saveFile)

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
        fromOtherGame: isFromOtherGen7Game(game.slug, pokemon)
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
    badges: null,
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
async function syncDetails (game: GameConnection, save: Gen7Save, recorded: Array<{ pokemon: Gen7Pokemon, body: { catchKey: string, level: number } }>): Promise<boolean> {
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
    friendship: pokemon.friendship,
    moves: pokemon.moves,
    ivs: pokemon.ivs,
    evs: pokemon.evs,
    stats: null
  }
}

/** How PokeHub knows a Gen 7 Pokémon: its encryption constant and personality value. */
export function gen7CatchKeyFor (pokemon: { encryptionConstant: number, personality: number }): string {
  return `gen7-${hex(pokemon.encryptionConstant)}-${hex(pokemon.personality)}`
}

function hex (value: number) {
  return (value >>> 0).toString(16).padStart(8, '0')
}
