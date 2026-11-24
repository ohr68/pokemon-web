// The Gen 3 games whose saves PokeHub reads, by slug: their ROM's game code minus the region
// letter (BPRE is the US FireRed), and the number the game writes as a Pokémon's origin when
// it catches one. A game must be listed here before its play page gets the save panel, since
// the reader, writer and rules are checked game by game.
interface SaveGame {
  romCode: string
  originGame: number
  // Shop purchases aren't tied to a game yet, so only one game takes them into its bag.
  receivesShopItems: boolean
}

const SAVE_GAMES: Record<string, SaveGame> = {
  firered: { romCode: 'BPR', originGame: 4, receivesShopItems: true },
  leafgreen: { romCode: 'BPG', originGame: 5, receivesShopItems: false }
}

/** Whether PokeHub reads this game's save, and the ROM is that game's. */
export function readsSaveOf (slug: string, romGameCode: string) {
  const game = SAVE_GAMES[slug]
  return game !== undefined && romGameCode.startsWith(game.romCode)
}

/**
 * Whether the save says another game caught this Pokémon. PokeHub then only takes it if it
 * moved the Pokémon into this game itself, so a save copied from another game doesn't pay its
 * catches again. Unknown games count every Pokémon as foreign.
 */
export function isFromOtherGame (slug: string, pokemon: { originGame: number }) {
  return SAVE_GAMES[slug]?.originGame !== pokemon.originGame
}

/** The origin a Pokémon PokeHub creates for this game gets, as if the game had caught it. */
export function originGameOf (slug: string): number {
  const game = SAVE_GAMES[slug]
  if (!game) throw new Error(`PokeHub doesn't read ${slug} saves.`)
  return game.originGame
}

export function receivesShopItems (slug: string) {
  return SAVE_GAMES[slug]?.receivesShopItems ?? false
}
