// Reads the Pokémon out of a Generation III save file (FireRed / LeafGreen), following the
// publicly documented save layout. Written from the format description, not from any
// existing save editor's code.
//
// The 128 KB save holds two copies of the game (slots A and B); the game writes them
// alternately, so the copy with the higher save index is the latest. Each copy is 14
// sections of 4 KB that the game stores in a rotating order, identified by a footer.

const SECTION_SIZE = 0x1000
const SECTION_DATA_SIZE = 0xF80
const SECTIONS_PER_SLOT = 14
const SLOT_B_OFFSET = 0xE000
const SECTION_SIGNATURE = 0x08012025

// Footer fields at the end of every section.
const FOOTER_ID = 0xFF4
const FOOTER_SIGNATURE = 0xFF8
const FOOTER_SAVE_INDEX = 0xFFC

// Section 0: trainer info. Section 1 (FireRed/LeafGreen): party. Sections 5–13: PC boxes.
const TRAINER_SECTION = 0
const TEAM_SECTION = 1
const FIRST_PC_SECTION = 5
const LAST_PC_SECTION = 13
const LAST_PC_SECTION_DATA_SIZE = 2000

const TRAINER_ID_OFFSET = 0x0A
const TEAM_SIZE_OFFSET = 0x34
const TEAM_OFFSET = 0x38
const PARTY_POKEMON_SIZE = 100
const BOX_POKEMON_SIZE = 80
const PC_POKEMON_OFFSET = 4
const PC_CAPACITY = 14 * 30

// Inside a Pokémon: the 48 encrypted bytes hold four 12-byte blocks whose order depends on
// the personality value: Growth, Attacks, EVs/condition, Misc.
const DATA_OFFSET = 0x20
const DATA_SIZE = 48
const BLOCK_SIZE = 12
const BLOCK_ORDERS = [
  'GAEM', 'GAME', 'GEAM', 'GEMA', 'GMAE', 'GMEA',
  'AGEM', 'AGME', 'AEGM', 'AEMG', 'AMGE', 'AMEG',
  'EGAM', 'EGMA', 'EAGM', 'EAMG', 'EMGA', 'EMAG',
  'MGAE', 'MGEA', 'MAGE', 'MAEG', 'MEGA', 'MEAG'
]
const PARTY_LEVEL_OFFSET = 0x54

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
  location: 'party' | 'box'
}

export interface Gen3Save {
  trainerId: number
  pokemon: Gen3Pokemon[]
  // Entries that were eggs or failed their checksum, skipped.
  skipped: number
}

export class Gen3SaveError extends Error {}

export function readGen3Save (file: ArrayBuffer): Gen3Save {
  const view = new DataView(file)

  const slot = [0, SLOT_B_OFFSET]
    .map((offset) => readSlot(view, offset))
    .filter((s): s is Slot => s !== null)
    .sort((a, b) => b.saveIndex - a.saveIndex)[0]

  if (!slot) {
    throw new Gen3SaveError('No valid save found. Save the game in FireRed first, then sync.')
  }

  const trainer = slot.sections.get(TRAINER_SECTION)!
  const trainerId = view.getUint32(trainer + TRAINER_ID_OFFSET, true)

  const pokemon: Gen3Pokemon[] = []
  let skipped = 0

  const collect = (bytes: Uint8Array, location: 'party' | 'box') => {
    const decoded = readPokemon(bytes, location)
    if (decoded === 'empty') return
    if (decoded === 'skip') {
      skipped++
      return
    }
    pokemon.push(decoded)
  }

  const team = slot.sections.get(TEAM_SECTION)!
  const teamSize = Math.min(view.getUint32(team + TEAM_SIZE_OFFSET, true), 6)
  for (let i = 0; i < teamSize; i++) {
    const start = team + TEAM_OFFSET + i * PARTY_POKEMON_SIZE
    collect(new Uint8Array(file, start, PARTY_POKEMON_SIZE), 'party')
  }

  const pc = readPcBuffer(file, slot)
  for (let i = 0; i < PC_CAPACITY; i++) {
    const start = PC_POKEMON_OFFSET + i * BOX_POKEMON_SIZE
    collect(pc.subarray(start, start + BOX_POKEMON_SIZE), 'box')
  }

  return { trainerId, pokemon, skipped }
}

interface Slot {
  saveIndex: number
  // Section id → byte offset of that section in the file.
  sections: Map<number, number>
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
function readPcBuffer (file: ArrayBuffer, slot: Slot): Uint8Array {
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

function readPokemon (bytes: Uint8Array, location: 'party' | 'box'): Gen3Pokemon | 'empty' | 'skip' {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const personality = view.getUint32(0, true)
  const originalTrainerId = view.getUint32(4, true)

  if (personality === 0 && originalTrainerId === 0) return 'empty'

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
    location
  }
}

// The Gen 3 character set (English games): letters, digits and common punctuation.
// Anything else becomes "?".
function decodeText (bytes: Uint8Array): string {
  let text = ''

  for (const byte of bytes) {
    if (byte === 0xFF) break
    text += decodeChar(byte)
  }

  return text.trim()
}

function decodeChar (byte: number): string {
  if (byte >= 0xBB && byte <= 0xD4) return String.fromCharCode(65 + byte - 0xBB) // A–Z
  if (byte >= 0xD5 && byte <= 0xEE) return String.fromCharCode(97 + byte - 0xD5) // a–z
  if (byte >= 0xA1 && byte <= 0xAA) return String.fromCharCode(48 + byte - 0xA1) // 0–9

  const punctuation: Record<number, string> = {
    0x00: ' ',
    0xAB: '!',
    0xAC: '?',
    0xAD: '.',
    0xAE: '-',
    0xB0: '…',
    0xB1: '“',
    0xB2: '”',
    0xB3: '‘',
    0xB4: '’',
    0xB5: '♂',
    0xB6: '♀',
    0xB8: ',',
    0xBA: '/'
  }

  return punctuation[byte] ?? '?'
}
