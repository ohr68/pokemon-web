// The player's numbers in a FireRed/LeafGreen save. Money and the game's counters are stored
// XORed with the save's security key.

import { findLatestSlot, Gen3SaveError, SECTION_DATA_SIZE } from './save-reader.ts'

const PLAY_HOURS_OFFSET = 0x0E
const PLAY_MINUTES_OFFSET = 0x10
const PLAY_SECONDS_OFFSET = 0x11
const POKEDEX_OWNED_OFFSET = 0x28
const POKEDEX_SEEN_OFFSET = 0x5C
const SECURITY_KEY_OFFSET = 0xF20
const POKEDEX_SPECIES = 386

const FIRST_SAVE_BLOCK_SECTION = 1
const MONEY_OFFSET = 0x290
const GAME_STATS_OFFSET = 0x1200

// Each counter's position in the game's list of stats.
const COUNTERS = {
  saves: 0,
  steps: 5,
  totalBattles: 7,
  wildBattles: 8,
  trainerBattles: 9,
  hallOfFame: 10,
  captures: 11,
  fishingCaptures: 12,
  eggsHatched: 13,
  evolutions: 14,
  pokemonCenter: 15
} as const

export type GameCounter = keyof typeof COUNTERS

export interface GameStats {
  playTimeSeconds: number
  money: number
  pokedexSeen: number
  pokedexOwned: number
  counters: Record<GameCounter, number>
}

export function readGameStats (file: ArrayBuffer): GameStats {
  const slot = findLatestSlot(file)
  if (!slot) throw new Gen3SaveError('No valid save found. Save the game in the game first.')

  const view = new DataView(file)
  const trainer = slot.sections.get(0)!
  const key = view.getUint32(trainer + SECURITY_KEY_OFFSET, true)

  // Save block 1 spans sections 1 to 4, read as one.
  const blockOffset = (offset: number) =>
    slot.sections.get(FIRST_SAVE_BLOCK_SECTION + Math.floor(offset / SECTION_DATA_SIZE))! + (offset % SECTION_DATA_SIZE)
  const secret = (offset: number) => (view.getUint32(blockOffset(offset), true) ^ key) >>> 0

  const counters = Object.fromEntries(
    Object.entries(COUNTERS).map(([name, index]) => [name, secret(GAME_STATS_OFFSET + index * 4)])
  ) as Record<GameCounter, number>

  return {
    playTimeSeconds: view.getUint16(trainer + PLAY_HOURS_OFFSET, true) * 3600 +
      view.getUint8(trainer + PLAY_MINUTES_OFFSET) * 60 +
      view.getUint8(trainer + PLAY_SECONDS_OFFSET),
    money: secret(MONEY_OFFSET),
    pokedexSeen: countFlags(view, trainer + POKEDEX_SEEN_OFFSET),
    pokedexOwned: countFlags(view, trainer + POKEDEX_OWNED_OFFSET),
    counters
  }
}

function countFlags (view: DataView, start: number) {
  let count = 0

  for (let i = 0; i < POKEDEX_SPECIES; i++) {
    if ((view.getUint8(start + (i >> 3)) >> (i & 7)) & 1) count++
  }

  return count
}
