import { fireRedApi } from '@/lib/firered-auth.ts'
import { pokehubApi } from '@/lib/pokehub-api.ts'
import { readGen3Save, type Gen3Pokemon } from './save-reader.ts'

interface Gen3Data {
  species: Array<{ gen3Index: number, speciesId: number, name: string, growthRate: string | null }>
  growthRates: Record<string, number[]>
}

interface PlayerSave {
  pokemon: Array<{ id: string }>
}

export interface SyncProgress {
  done: number
  total: number
}

export interface SyncResult {
  // Pokémon found in the party and boxes.
  found: number
  added: number
  alreadySynced: number
  // Eggs and corrupted entries, plus species PokeHub couldn't match.
  skipped: number
}

// Sends at most this many catches at once.
const PARALLEL_CATCHES = 4

/**
 * Reads the party and PC boxes from a FireRed save and records each Pokémon in the player's
 * FireRed save on PokeHub. Every Gen 3 Pokémon is identified by its personality value and
 * original trainer id, used as the catch key, so syncing again never creates duplicates.
 */
export async function syncFireRedSave (
  saveFile: ArrayBuffer,
  onProgress: (progress: SyncProgress) => void
): Promise<SyncResult> {
  const save = readGen3Save(saveFile)

  const [{ data: gen3 }, { data: before }] = await Promise.all([
    pokehubApi.get<Gen3Data>('pokedex/species/gen3'),
    fireRedApi.get<PlayerSave>('game/save')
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
      catchKey: `gen3-${hex(pokemon.personality)}-${hex(pokemon.originalTrainerId)}`,
      nickname: nicknameFor(pokemon, species.name)
    }]
  })

  let added = 0
  let done = 0
  onProgress({ done, total: catches.length })

  for (let i = 0; i < catches.length; i += PARALLEL_CATCHES) {
    const ids = await Promise.all(catches.slice(i, i + PARALLEL_CATCHES).map(async (body) => {
      const { data: id } = await fireRedApi.post<string>('game/save/pokemon', body)
      return id
    }))

    added += ids.filter((id) => !alreadyThere.has(id)).length
    done += ids.length
    onProgress({ done, total: catches.length })
  }

  return {
    found: save.pokemon.length,
    added,
    alreadySynced: catches.length - added,
    skipped: save.skipped + (save.pokemon.length - catches.length)
  }
}

// Box Pokémon only store experience: the level is the highest one whose threshold it reached.
function levelFromExperience (experience: number, table: number[] | undefined): number {
  if (!table) return 1

  let level = 1
  table.forEach((needed, index) => {
    if (experience >= needed) level = index + 1
  })

  return level
}

// A Pokémon without a nickname carries its species name in capitals (BULBASAUR); only real
// nicknames are kept. Compared on letters alone, so NIDORAN♀ matches nidoran-f.
function nicknameFor (pokemon: Gen3Pokemon, speciesName: string): string | null {
  const letters = (text: string) => text.toUpperCase().replace(/[^A-Z]/g, '')
  const nickname = letters(pokemon.nickname)

  return nickname === '' || letters(speciesName).startsWith(nickname) ? null : pokemon.nickname
}

function hex (value: number) {
  return (value >>> 0).toString(16).padStart(8, '0')
}
