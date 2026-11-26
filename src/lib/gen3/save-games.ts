// The Gen 3 games whose saves PokeHub reads, by slug: their ROM's game code minus the region
// letter (BPRE is the US FireRed), the number the game writes as a Pokémon's origin when it
// catches one, where a Pokémon PokeHub creates for it was met, and its save family. A game must be listed here before its play page gets the
// save panel, since the reader, writer and rules are checked game by game.
import { FAMILY_NAMES, type Gen3Family } from './layout.ts'
import { Gen3SaveError, readGen3Save, type Gen3Save } from './save-reader.ts'

interface SaveGame {
  romCode: string
  originGame: number
  // The game's own number for a town in its region.
  metLocation: number
  family: Gen3Family
  // What PokeHub writes into its save. A new family is read first, and written once a real save
  // has confirmed where it keeps its PC boxes and its bag.
  transfers: boolean
  items: boolean
  // A native 3DS port of the game (Twin Embers, Emerald 3DS): played on the console, which
  // sends its unchanged GBA save, so its page takes saves instead of running an emulator.
  port?: { saveFileName: string }
}

// Pallet Town in FireRed/LeafGreen's numbering, Littleroot Town in Ruby/Sapphire/Emerald's.
const PALLET_TOWN = 0x58
const LITTLEROOT_TOWN = 0x00

const SAVE_GAMES: Record<string, SaveGame> = {
  firered: { romCode: 'BPR', originGame: 4, metLocation: PALLET_TOWN, family: 'frlg', transfers: true, items: true },
  leafgreen: { romCode: 'BPG', originGame: 5, metLocation: PALLET_TOWN, family: 'frlg', transfers: true, items: true },
  ruby: { romCode: 'AXV', originGame: 2, metLocation: LITTLEROOT_TOWN, family: 'rs', transfers: true, items: true },
  sapphire: { romCode: 'AXP', originGame: 1, metLocation: LITTLEROOT_TOWN, family: 'rs', transfers: true, items: true },
  emerald: { romCode: 'BPE', originGame: 3, metLocation: LITTLEROOT_TOWN, family: 'e', transfers: true, items: true },
  // The ports write FireRed's and Emerald's own origin numbers. Nothing goes into their saves
  // yet: the console writes them, once the 3DS app can (phase 18d).
  'twin-embers': { romCode: 'BPR', originGame: 4, metLocation: PALLET_TOWN, family: 'frlg', transfers: false, items: false, port: { saveFileName: 'twinembers.sav' } },
  'emerald-3ds': { romCode: 'BPE', originGame: 3, metLocation: LITTLEROOT_TOWN, family: 'e', transfers: false, items: false, port: { saveFileName: 'emerald3ds.sav' } }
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

/**
 * Where a Pokémon PokeHub creates for this game comes from, as if the game had caught it: the
 * game itself, in a town of its region.
 */
export function originOf (slug: string): { originGame: number, metLocation: number } {
  const game = saveGameOf(slug)
  if (!game) throw new Error(`PokeHub doesn't read ${slug} saves.`)
  return { originGame: game.originGame, metLocation: game.metLocation }
}

/** The save file's name when this game is a 3DS port played on the console; null otherwise. */
export function portSaveFileOf (slug: string): string | null {
  return saveGameOf(slug)?.port?.saveFileName ?? null
}

/** Whether PokeHub reads this game's save. */
export function hasSaveSupport (slug: string) {
  return saveGameOf(slug) !== undefined
}

/** Whether Pokémon can move into and out of this game's save. */
export function transfersPokemonOf (slug: string) {
  return saveGameOf(slug)?.transfers ?? false
}

/** Whether shop items can go into this game's bag. */
export function takesShopItems (slug: string) {
  return saveGameOf(slug)?.items ?? false
}

/** Throws before a Pokémon is written into or taken out of a save PokeHub can't change yet. */
export function ensureTransfers (slug: string) {
  if (!transfersPokemonOf(slug)) {
    throw new Gen3SaveError('Por enquanto nenhum Pokémon entra nem sai deste jogo pelo PokeHub.')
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

/** The save family of this game, which tells the readers where its save keeps things. */
export function saveFamilyOf (slug: string): Gen3Family | undefined {
  return saveGameOf(slug)?.family
}

/** Reads a save for this game, refusing one from another save family. */
export function readGameSave (slug: string, file: ArrayBuffer): Gen3Save {
  const save = readGen3Save(file, saveFamilyOf(slug))
  ensureSaveFamily(slug, save.layout.family)
  return save
}
