// The Gen 3 games whose saves PokeHub reads, by slug: their ROM's game code minus the region
// letter (BPRE is the US FireRed), the number the game writes as a Pokémon's origin when it
// catches one, and its save family. A game must be listed here before its play page gets the
// save panel, since the reader, writer and rules are checked game by game.
import { FAMILY_NAMES, type Gen3Family } from './layout.ts'
import { Gen3SaveError, readGen3Save, type Gen3Save } from './save-reader.ts'

interface SaveGame {
  romCode: string
  originGame: number
  family: Gen3Family
  // PokeHub writes into its save (Pokémon arriving and leaving, shop items). A family is read
  // first, and written only once a real save has confirmed where its layout keeps things.
  writes: boolean
}

const SAVE_GAMES: Record<string, SaveGame> = {
  firered: { romCode: 'BPR', originGame: 4, family: 'frlg', writes: true },
  leafgreen: { romCode: 'BPG', originGame: 5, family: 'frlg', writes: true },
  ruby: { romCode: 'AXV', originGame: 2, family: 'rs', writes: false }
}

// The admin form suggests slugs from the name ("Pokémon Ruby" becomes pokemon-ruby), so a
// leading "pokemon-" names the same game.
function saveGameOf (slug: string): SaveGame | undefined {
  return SAVE_GAMES[slug.replace(/^pokemon-/, '')]
}

/** Whether PokeHub reads this game's save, and the ROM is that game's. */
export function readsSaveOf (slug: string, romGameCode: string) {
  const game = saveGameOf(slug)
  return game !== undefined && romGameCode.startsWith(game.romCode)
}

/**
 * Whether the save says another game caught this Pokémon. PokeHub then only takes it if it
 * moved the Pokémon into this game itself, so a save copied from another game doesn't pay its
 * catches again. Unknown games count every Pokémon as foreign.
 */
export function isFromOtherGame (slug: string, pokemon: { originGame: number }) {
  return saveGameOf(slug)?.originGame !== pokemon.originGame
}

/** The origin a Pokémon PokeHub creates for this game gets, as if the game had caught it. */
export function originGameOf (slug: string): number {
  const game = saveGameOf(slug)
  if (!game) throw new Error(`PokeHub doesn't read ${slug} saves.`)
  return game.originGame
}

/** Whether PokeHub reads this game's save. */
export function hasSaveSupport (slug: string) {
  return saveGameOf(slug) !== undefined
}

/** Whether PokeHub writes into this game's save, so Pokémon and shop items can go in. */
export function writesSaveOf (slug: string) {
  return saveGameOf(slug)?.writes ?? false
}

/** Throws before anything is written into a save PokeHub only reads for now. */
export function ensureWritable (slug: string) {
  if (!writesSaveOf(slug)) {
    throw new Gen3SaveError('Por enquanto o PokeHub só lê o save deste jogo: nada entra nem sai dele ainda.')
  }
}

/**
 * Throws, for the player, when a save from this family can't go into the game: a Ruby save
 * loaded into FireRed would be read and written at the wrong places.
 */
export function ensureSaveFamily (slug: string, family: Gen3Family) {
  const expected = saveGameOf(slug)?.family
  if (expected === undefined) throw new Gen3SaveError(`PokeHub doesn't read ${slug} saves.`)

  if (family !== expected) {
    throw new Gen3SaveError(`Esse save é de ${FAMILY_NAMES[family]}, e este jogo usa saves de ${FAMILY_NAMES[expected]}.`)
  }
}

/** Reads a save for this game, refusing one from another save family. */
export function readGameSave (slug: string, file: ArrayBuffer): Gen3Save {
  const save = readGen3Save(file)
  ensureSaveFamily(slug, save.layout.family)
  return save
}
