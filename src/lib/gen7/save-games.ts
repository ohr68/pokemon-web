// The Gen 7 games whose saves PokeHub reads, by slug: which save they use and the number the
// game writes as a Pokémon's origin when it catches one. These games run outside PokeHub (on a
// console or in the Azahar app), so their page takes an uploaded save instead of an emulator.
import { GEN7_GAME_NAMES, Gen7SaveError, readGen7Save, type Gen7Game, type Gen7Save } from './save-reader.ts'

interface Gen7SaveGame {
  game: Gen7Game
  version: number
  name: string
}

const GEN7_GAMES: Record<string, Gen7SaveGame> = {
  sun: { game: 'sm', version: 30, name: 'Sun' },
  moon: { game: 'sm', version: 31, name: 'Moon' },
  'ultra-sun': { game: 'usum', version: 32, name: 'Ultra Sun' },
  'ultra-moon': { game: 'usum', version: 33, name: 'Ultra Moon' }
}

const NAMES_BY_VERSION = new Map(Object.values(GEN7_GAMES).map((g) => [g.version, g.name]))

// The admin form suggests slugs from the name ("Pokémon Sun" becomes pokemon-sun).
function gen7GameOf (slug: string): Gen7SaveGame | undefined {
  return GEN7_GAMES[slug.replace(/^pokemon-/, '')]
}

/** Whether this game is played outside PokeHub and synced by uploading its Gen 7 save. */
export function isGen7Game (slug: string) {
  return gen7GameOf(slug) !== undefined
}

/**
 * Whether the save says another game caught this Pokémon (another Gen 7 game, or one brought
 * through Pokémon Bank). PokeHub then records it only if it put it there itself.
 */
export function isFromOtherGen7Game (slug: string, pokemon: { originGame: number }) {
  return gen7GameOf(slug)?.version !== pokemon.originGame
}

/** Reads a save for this game, refusing one from another game. */
export function readGen7GameSave (slug: string, file: ArrayBuffer): Gen7Save {
  const expected = gen7GameOf(slug)
  if (!expected) throw new Gen7SaveError(`PokeHub doesn't read ${slug} saves.`)

  const save = readGen7Save(file)

  if (save.game !== expected.game) {
    throw new Gen7SaveError(`Esse save é de ${GEN7_GAME_NAMES[save.game]}, e este jogo é ${expected.name}.`)
  }
  // Sun and Moon share a layout, so only the save's own version tells them apart.
  if (save.version !== expected.version) {
    throw new Gen7SaveError(`Esse save é de ${NAMES_BY_VERSION.get(save.version) ?? 'outro jogo'}, e este jogo é ${expected.name}.`)
  }

  return save
}
