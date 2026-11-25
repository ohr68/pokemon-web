// Where each Gen 3 save family keeps what PokeHub reads and writes. The sections, the PC boxes
// and the Pokémon themselves are the same in every Gen 3 game; the rest moved between
// Ruby/Sapphire, FireRed/LeafGreen and Emerald. Positions follow the publicly documented save
// layout. A real Ruby save confirmed Ruby/Sapphire's party, money, counters, PC boxes and items
// pocket; its badge flags still wait on a first badge. A real Emerald save confirmed its party,
// money, counters, key and items pocket; its Poké Ball pocket and badges wait on more play.

import { HOENN_BADGES, KANTO_BADGES, type GameBadge } from './badges.ts'

export type Gen3Family = 'frlg' | 'rs' | 'e'

export type BagPocket = 'items' | 'balls'

export interface Gen3Layout {
  family: Gen3Family
  // What the game writes at 0xAC in section 0, which tells the families apart. Emerald keeps
  // its security key there instead, so any other value hints at Emerald.
  gameCode: number | null
  // Section 1: the party.
  teamSizeOffset: number
  teamOffset: number
  // Save block 1 (sections 1 to 4 read as one): event flags, money and the game's counters.
  flagsOffset: number
  firstBadgeFlag: number
  moneyOffset: number
  gameStatsOffset: number
  // Section 0: the key money, counters and item quantities are XORed with. Ruby/Sapphire
  // store them as they are.
  securityKeyOffset: number | null
  // Section 1: the bag pockets PokeHub fills.
  pockets: Record<BagPocket, { offset: number, slots: number }>
  badges: readonly GameBadge[]
}

export const FRLG_LAYOUT: Gen3Layout = {
  family: 'frlg',
  gameCode: 1,
  teamSizeOffset: 0x34,
  teamOffset: 0x38,
  flagsOffset: 0xEE0,
  firstBadgeFlag: 0x820,
  moneyOffset: 0x290,
  gameStatsOffset: 0x1200,
  securityKeyOffset: 0xF20,
  pockets: {
    items: { offset: 0x310, slots: 42 },
    balls: { offset: 0x430, slots: 13 }
  },
  badges: KANTO_BADGES
}

export const RS_LAYOUT: Gen3Layout = {
  family: 'rs',
  gameCode: 0,
  teamSizeOffset: 0x234,
  teamOffset: 0x238,
  flagsOffset: 0x1220,
  firstBadgeFlag: 0x807,
  moneyOffset: 0x490,
  gameStatsOffset: 0x1540,
  securityKeyOffset: null,
  pockets: {
    items: { offset: 0x560, slots: 20 },
    balls: { offset: 0x600, slots: 16 }
  },
  badges: HOENN_BADGES
}

// Ruby's party, with its own flags, counters and pockets after Ruby's, and FireRed's habit of
// XORing money, counters and item quantities with a key, which sits at 0xAC.
export const E_LAYOUT: Gen3Layout = {
  family: 'e',
  gameCode: null,
  teamSizeOffset: 0x234,
  teamOffset: 0x238,
  flagsOffset: 0x1270,
  firstBadgeFlag: 0x867,
  moneyOffset: 0x490,
  gameStatsOffset: 0x159C,
  securityKeyOffset: 0xAC,
  pockets: {
    items: { offset: 0x560, slots: 30 },
    balls: { offset: 0x650, slots: 16 }
  },
  badges: HOENN_BADGES
}

const LAYOUTS: Record<Gen3Family, Gen3Layout> = { frlg: FRLG_LAYOUT, rs: RS_LAYOUT, e: E_LAYOUT }

export const FAMILY_NAMES: Record<Gen3Family, string> = {
  frlg: 'FireRed/LeafGreen',
  rs: 'Ruby/Sapphire',
  e: 'Emerald'
}

export const GAME_CODE_OFFSET = 0xAC

/**
 * The layout for a save, from the game code its section 0 holds: 1 is FireRed/LeafGreen, 0 is
 * Ruby/Sapphire and anything else is Emerald's key. A save for a game known to be Emerald is
 * read as Emerald whatever it holds, since its key can happen to be 0 or 1.
 */
export function layoutFor (gameCode: number, family?: Gen3Family): Gen3Layout {
  if (family === 'e') return E_LAYOUT
  return Object.values(LAYOUTS).find((layout) => layout.gameCode === gameCode) ?? E_LAYOUT
}

/** The save's security key, or 0 for a family that doesn't use one. */
export function securityKey (view: DataView, trainerSection: number, layout: Gen3Layout): number {
  return layout.securityKeyOffset === null ? 0 : view.getUint32(trainerSection + layout.securityKeyOffset, true)
}
