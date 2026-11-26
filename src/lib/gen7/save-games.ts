// The 3DS games whose saves PokeHub reads (Gen 6 and Gen 7), by slug: which save layout they use
// and the number the game writes as a Pokémon's origin when it catches one. These games run
// outside PokeHub (on a console or in the Azahar app), so their page takes their save instead
// of an emulator.
import { readGen6Save, XY_SAVE_SIZE, type Gen6Save } from '@/lib/gen6/save-reader.ts'
import { GEN7_GAME_NAMES, Gen7SaveError, readGen7Save, type Gen7Game, type Gen7Save } from './save-reader.ts'

type SaveLayout = Gen7Game | 'xy'

interface ConsoleGame {
  layout: SaveLayout
  version: number
  name: string
}

/** A 3DS game's save, as PokeHub reads it: Gen 6 also has gym badges. */
export type ConsoleSave = Gen6Save | Gen7Save

const CONSOLE_GAMES: Record<string, ConsoleGame> = {
  x: { layout: 'xy', version: 24, name: 'X' },
  y: { layout: 'xy', version: 25, name: 'Y' },
  sun: { layout: 'sm', version: 30, name: 'Sun' },
  moon: { layout: 'sm', version: 31, name: 'Moon' },
  'ultra-sun': { layout: 'usum', version: 32, name: 'Ultra Sun' },
  'ultra-moon': { layout: 'usum', version: 33, name: 'Ultra Moon' }
}

const LAYOUT_NAMES: Record<SaveLayout, string> = { ...GEN7_GAME_NAMES, xy: 'X/Y' }

const NAMES_BY_VERSION = new Map(Object.values(CONSOLE_GAMES).map((g) => [g.version, g.name]))

// The admin form suggests slugs from the name ("Pokémon Sun" becomes pokemon-sun).
function consoleGameOf (slug: string): ConsoleGame | undefined {
  return CONSOLE_GAMES[slug.replace(/^pokemon-/, '')]
}

/** Whether this game is played on a 3DS (or in Azahar) and synced from its save. */
export function isConsoleGame (slug: string) {
  return consoleGameOf(slug) !== undefined
}

/**
 * Whether the save says another game caught this Pokémon (another 3DS game, or one brought
 * through the Poké Transporter or Pokémon Bank). PokeHub then records it only if it put it there
 * itself.
 */
export function isFromOtherConsoleGame (slug: string, pokemon: { originGame: number }) {
  return consoleGameOf(slug)?.version !== pokemon.originGame
}

/** Reads a save for this game, refusing one from another game. */
export function readConsoleGameSave (slug: string, file: ArrayBuffer): ConsoleSave {
  const expected = consoleGameOf(slug)
  if (!expected) throw new Gen7SaveError(`PokeHub doesn't read ${slug} saves.`)

  // The size tells the generations apart; each reader then checks the rest.
  const save = file.byteLength === XY_SAVE_SIZE ? readGen6Save(file) : readGen7Save(file)

  if (save.game !== expected.layout) {
    throw new Gen7SaveError(`Esse save é de ${LAYOUT_NAMES[save.game]}, e este jogo é ${expected.name}.`)
  }
  // The two games of a pair share a layout, so only the save's own version tells them apart.
  if (save.version !== expected.version) {
    throw new Gen7SaveError(`Esse save é de ${NAMES_BY_VERSION.get(save.version) ?? 'outro jogo'}, e este jogo é ${expected.name}.`)
  }

  return save
}
