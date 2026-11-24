// Reads the Pokémon out of a Generation III save file (FireRed/LeafGreen or Ruby/Sapphire;
// layout.ts holds where each keeps things), following the publicly documented save layout. Written from the format description, not from any
// existing save editor's code.
//
// The 128 KB save holds two copies of the game (slots A and B); the game writes them
// alternately, so the copy with the higher save index is the latest. Each copy is 14
// sections of 4 KB that the game stores in a rotating order, identified by a footer.

import { GAME_CODE_OFFSET, layoutForGameCode, type Gen3Layout } from './layout.ts'
import { decodeText } from './text.ts'

export const SECTION_SIZE = 0x1000
export const SECTION_DATA_SIZE = 0xF80
const SECTIONS_PER_SLOT = 14
const SLOT_B_OFFSET = 0xE000
const SECTION_SIGNATURE = 0x08012025

// Footer fields at the end of every section.
const FOOTER_ID = 0xFF4
export const FOOTER_CHECKSUM = 0xFF6
const FOOTER_SIGNATURE = 0xFF8
const FOOTER_SAVE_INDEX = 0xFFC

// Section 0: trainer info. Section 1: party. Sections 5–13: PC boxes. Save block 1 spans
// sections 1 to 4, read as one; it holds the event flags, where each badge is one bit.
const TRAINER_SECTION = 0
const TEAM_SECTION = 1
const FIRST_SAVE_BLOCK_SECTION = 1
export const FIRST_PC_SECTION = 5
export const LAST_PC_SECTION = 13
export const LAST_PC_SECTION_DATA_SIZE = 2000

const PLAYER_NAME_OFFSET = 0x00
const PLAYER_NAME_SIZE = 8
const PLAYER_GENDER_OFFSET = 0x08
const TRAINER_ID_OFFSET = 0x0A
const PARTY_POKEMON_SIZE = 100
export const BOX_POKEMON_SIZE = 80
export const PC_POKEMON_OFFSET = 4
export const PC_CAPACITY = 14 * 30

// Inside a Pokémon: the 48 encrypted bytes hold four 12-byte blocks whose order depends on
// the personality value: Growth, Attacks, EVs/condition, Misc.
export const DATA_OFFSET = 0x20
export const DATA_SIZE = 48
export const BLOCK_SIZE = 12
export const BLOCK_ORDERS = [
  'GAEM', 'GAME', 'GEAM', 'GEMA', 'GMAE', 'GMEA',
  'AGEM', 'AGME', 'AEGM', 'AEMG', 'AMGE', 'AMEG',
  'EGAM', 'EGMA', 'EAGM', 'EAMG', 'EMGA', 'EMAG',
  'MGAE', 'MGEA', 'MAGE', 'MAEG', 'MEGA', 'MEAG'
]
const PARTY_LEVEL_OFFSET = 0x54

export interface Gen3Move {
  id: number
  pp: number
  // PP Ups used on this move, 0 to 3.
  ppUps: number
}

// Only the party keeps these: a Pokémon's stats are worked out again when it leaves the PC.
export interface Gen3PartyStats {
  currentHp: number
  maxHp: number
  attack: number
  defense: number
  speed: number
  specialAttack: number
  specialDefense: number
}

export interface Gen3Battle {
  // 0 to 24, in the games' order (Hardy to Quirky).
  nature: number
  abilitySlot: number
  heldItemId: number
  friendship: number
  moves: Gen3Move[]
  // HP, Attack, Defense, Speed, Sp. Atk, Sp. Def.
  ivs: number[]
  evs: number[]
  stats: Gen3PartyStats | null
}

export interface Gen3Pokemon {
  // With the original trainer id, identifies this exact Pokémon.
  personality: number
  originalTrainerId: number
  // The species' number inside Gen 3 games (not the national number after #251).
  gen3Species: number
  experience: number
  // Only known for party Pokémon; box Pokémon only store experience.
  level: number | null
  nickname: string
  isShiny: boolean
  // The game that caught it, as Gen 3 numbers them (4 FireRed, 5 LeafGreen, 1 to 3 Ruby,
  // Sapphire and Emerald). It stays the same when the Pokémon is traded.
  originGame: number
  location: 'party' | 'box'
  // Where it sits in the PC (0 is box 1, slot 1), for box Pokémon.
  boxSlot: number | null
  battle: Gen3Battle
  // Its 80 bytes as the game stores them in a box (encrypted); a party Pokémon's first 80.
  raw: Uint8Array
}

export interface Gen3Save {
  // Trainer id (low 16 bits) and secret id (high 16 bits), as the game stores them.
  trainerId: number
  // The player's name as the game stores it (8 bytes, ended with 0xFF), and gender.
  playerName: Uint8Array
  playerIsFemale: boolean
  // Where this save's family keeps things, told apart by the game code in section 0.
  layout: Gen3Layout
  // The region's 8 badges, in gym order: earned or not.
  badges: boolean[]
  pokemon: Gen3Pokemon[]
  // Entries that were eggs or failed their checksum, skipped.
  skipped: number
}

export class Gen3SaveError extends Error {}

export function readGen3Save (file: ArrayBuffer): Gen3Save {
  const view = new DataView(file)
  const slot = findLatestSlot(file)

  if (!slot) {
    throw new Gen3SaveError('No valid save found. Save the game in the game first, then sync.')
  }

  const trainer = slot.sections.get(TRAINER_SECTION)!
  const layout = readLayout(view, trainer)
  const trainerId = view.getUint32(trainer + TRAINER_ID_OFFSET, true)
  const playerName = new Uint8Array(file.slice(trainer + PLAYER_NAME_OFFSET, trainer + PLAYER_NAME_OFFSET + PLAYER_NAME_SIZE))
  const playerIsFemale = view.getUint8(trainer + PLAYER_GENDER_OFFSET) === 1

  const pokemon: Gen3Pokemon[] = []
  let skipped = 0

  const collect = (bytes: Uint8Array, location: 'party' | 'box', boxSlot: number | null = null) => {
    const decoded = readPokemon(bytes, location, boxSlot)
    if (decoded === 'empty') return
    if (decoded === 'skip') {
      skipped++
      return
    }
    pokemon.push(decoded)
  }

  const team = slot.sections.get(TEAM_SECTION)!
  const teamSize = Math.min(view.getUint32(team + layout.teamSizeOffset, true), 6)
  for (let i = 0; i < teamSize; i++) {
    const start = team + layout.teamOffset + i * PARTY_POKEMON_SIZE
    collect(new Uint8Array(file, start, PARTY_POKEMON_SIZE), 'party')
  }

  const pc = readPcBuffer(file, slot)
  for (let i = 0; i < PC_CAPACITY; i++) {
    const start = PC_POKEMON_OFFSET + i * BOX_POKEMON_SIZE
    collect(pc.subarray(start, start + BOX_POKEMON_SIZE), 'box', i)
  }

  return { trainerId, playerName, playerIsFemale, layout, badges: readBadges(view, slot, layout), pokemon, skipped }
}

export interface Slot {
  saveIndex: number
  // Section id → byte offset of that section in the file.
  sections: Map<number, number>
}

/**
 * Where the save's family keeps things. Emerald, and anything else with an unknown game code,
 * isn't read: its positions differ again.
 */
export function readLayout (view: DataView, trainerSection: number): Gen3Layout {
  const layout = layoutForGameCode(view.getUint32(trainerSection + GAME_CODE_OFFSET, true))
  if (!layout) throw new Gen3SaveError('Esse save é de Emerald ou de outro jogo que o PokeHub ainda não lê.')
  return layout
}

/** A byte of save block 1, which spans sections 1 to 4. */
export function saveBlockOffset (slot: Slot, offset: number): number {
  return slot.sections.get(FIRST_SAVE_BLOCK_SECTION + Math.floor(offset / SECTION_DATA_SIZE))! + (offset % SECTION_DATA_SIZE)
}

function readBadges (view: DataView, slot: Slot, layout: Gen3Layout): boolean[] {
  return layout.badges.map((_, i) => {
    const flag = layout.firstBadgeFlag + i
    const at = saveBlockOffset(slot, layout.flagsOffset + (flag >> 3))
    return ((view.getUint8(at) >> (flag & 7)) & 1) === 1
  })
}

/**
 * The latest of the save's two copies, or null when neither is valid.
 */
export function findLatestSlot (file: ArrayBuffer): Slot | null {
  const view = new DataView(file)

  return [0, SLOT_B_OFFSET]
    .map((offset) => readSlot(view, offset))
    .filter((s): s is Slot => s !== null)
    .sort((a, b) => b.saveIndex - a.saveIndex)[0] ?? null
}

function readSlot (view: DataView, base: number): Slot | null {
  if (view.byteLength < base + SECTIONS_PER_SLOT * SECTION_SIZE) return null

  const sections = new Map<number, number>()
  let saveIndex = -1

  for (let i = 0; i < SECTIONS_PER_SLOT; i++) {
    const offset = base + i * SECTION_SIZE

    if (view.getUint32(offset + FOOTER_SIGNATURE, true) !== SECTION_SIGNATURE) return null

    sections.set(view.getUint16(offset + FOOTER_ID, true), offset)
    saveIndex = view.getUint32(offset + FOOTER_SAVE_INDEX, true)
  }

  return sections.size === SECTIONS_PER_SLOT ? { saveIndex, sections } : null
}

// The PC data is split across sections 5–13; stitched together it reads as one buffer.
export function readPcBuffer (file: ArrayBuffer, slot: Slot): Uint8Array {
  const parts: Uint8Array[] = []

  for (let id = FIRST_PC_SECTION; id <= LAST_PC_SECTION; id++) {
    const size = id === LAST_PC_SECTION ? LAST_PC_SECTION_DATA_SIZE : SECTION_DATA_SIZE
    parts.push(new Uint8Array(file, slot.sections.get(id)!, size))
  }

  const pc = new Uint8Array(parts.reduce((total, p) => total + p.length, 0))
  let offset = 0
  for (const part of parts) {
    pc.set(part, offset)
    offset += part.length
  }

  return pc
}

export function isEmptySlot (bytes: Uint8Array): boolean {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)

  return view.getUint32(0, true) === 0 && view.getUint32(4, true) === 0
}

function readPokemon (bytes: Uint8Array, location: 'party' | 'box', boxSlot: number | null): Gen3Pokemon | 'empty' | 'skip' {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const personality = view.getUint32(0, true)
  const originalTrainerId = view.getUint32(4, true)

  if (isEmptySlot(bytes)) return 'empty'

  // Decrypt the 48 data bytes: each 32-bit word XOR (personality XOR trainer id).
  const key = (personality ^ originalTrainerId) >>> 0
  const data = new DataView(new ArrayBuffer(DATA_SIZE))
  for (let i = 0; i < DATA_SIZE; i += 4) {
    data.setUint32(i, (view.getUint32(DATA_OFFSET + i, true) ^ key) >>> 0, true)
  }

  // The stored checksum is the 16-bit sum of the decrypted data; a mismatch means corrupted.
  let checksum = 0
  for (let i = 0; i < DATA_SIZE; i += 2) checksum = (checksum + data.getUint16(i, true)) & 0xFFFF
  if (checksum !== view.getUint16(0x1C, true)) return 'skip'

  const order = BLOCK_ORDERS[personality % 24]
  const growth = order.indexOf('G') * BLOCK_SIZE
  const misc = order.indexOf('M') * BLOCK_SIZE
  const attacks = order.indexOf('A') * BLOCK_SIZE
  const evBlock = order.indexOf('E') * BLOCK_SIZE

  const gen3Species = data.getUint16(growth, true)
  if (gen3Species === 0) return 'empty'

  const isEgg = ((data.getUint32(misc + 4, true) >>> 30) & 1) === 1
  if (isEgg) return 'skip'

  // Shiny when trainer id XOR secret id XOR both halves of the personality is below 8.
  const shinyValue = (originalTrainerId & 0xFFFF) ^ (originalTrainerId >>> 16) ^ (personality & 0xFFFF) ^ (personality >>> 16)

  return {
    personality,
    originalTrainerId,
    gen3Species,
    experience: data.getUint32(growth + 4, true),
    level: location === 'party' ? view.getUint8(PARTY_LEVEL_OFFSET) : null,
    nickname: decodeText(bytes.subarray(0x08, 0x12)),
    isShiny: shinyValue < 8,
    // Bits 7 to 10 of the origins word, after the met level.
    originGame: (data.getUint16(misc + 2, true) >>> 7) & 0xF,
    location,
    boxSlot,
    battle: readBattle(view, data, personality, growth, attacks, evBlock, misc, location),
    raw: bytes.slice(0, BOX_POKEMON_SIZE)
  }
}

function readBattle (
  view: DataView,
  data: DataView,
  personality: number,
  growth: number,
  attacks: number,
  evBlock: number,
  misc: number,
  location: 'party' | 'box'
): Gen3Battle {
  const ppBonuses = data.getUint8(growth + 8)
  const moves: Gen3Move[] = []

  for (let i = 0; i < 4; i++) {
    const id = data.getUint16(attacks + i * 2, true)
    if (id !== 0) moves.push({ id, pp: data.getUint8(attacks + 8 + i), ppUps: (ppBonuses >> (i * 2)) & 3 })
  }

  const ivWord = data.getUint32(misc + 4, true)

  return {
    nature: personality % 25,
    abilitySlot: ivWord >>> 31,
    heldItemId: data.getUint16(growth + 2, true),
    friendship: data.getUint8(growth + 9),
    moves,
    ivs: Array.from({ length: 6 }, (_, i) => (ivWord >>> (i * 5)) & 31),
    evs: Array.from({ length: 6 }, (_, i) => data.getUint8(evBlock + i)),
    stats: location === 'party'
      ? {
          currentHp: view.getUint16(0x56, true),
          maxHp: view.getUint16(0x58, true),
          attack: view.getUint16(0x5A, true),
          defense: view.getUint16(0x5C, true),
          speed: view.getUint16(0x5E, true),
          specialAttack: view.getUint16(0x60, true),
          specialDefense: view.getUint16(0x62, true)
        }
      : null
  }
}
