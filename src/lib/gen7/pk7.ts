// A Gen 7 Pokémon (Sun, Moon, Ultra Sun, Ultra Moon), following the publicly documented pk7
// format: 232 bytes in a box, 260 in the party. Written from the format description, not from
// any existing save editor's code.
//
// The first 8 bytes are plain: the encryption constant, then the checksum. The other 224 are
// four 56-byte blocks, shuffled in an order the encryption constant picks and XORed with a
// stream seeded by it. A party Pokémon's last 28 bytes (its level and stats) use the same stream
// started again.

export const BOX_PK7_SIZE = 0xE8
export const PARTY_PK7_SIZE = 0x104

const DATA_START = 8
const BLOCK_SIZE = 56

// Where each of the four blocks went, for each of the 24 orders (the 8 after them repeat the
// first 8). Read as: block i of the Pokémon is stored at position ORDERS[order][i].
export const BLOCK_ORDERS = [
  [0, 1, 2, 3], [0, 1, 3, 2], [0, 2, 1, 3], [0, 3, 1, 2], [0, 2, 3, 1], [0, 3, 2, 1],
  [1, 0, 2, 3], [1, 0, 3, 2], [2, 0, 1, 3], [3, 0, 1, 2], [2, 0, 3, 1], [3, 0, 2, 1],
  [1, 2, 0, 3], [1, 3, 0, 2], [2, 1, 0, 3], [3, 1, 0, 2], [2, 3, 0, 1], [3, 2, 0, 1],
  [1, 2, 3, 0], [1, 3, 2, 0], [2, 1, 3, 0], [3, 1, 2, 0], [2, 3, 1, 0], [3, 2, 1, 0]
]

export function blockOrder (encryptionConstant: number) {
  return BLOCK_ORDERS[((encryptionConstant >>> 13) & 31) % 24]
}

// The games' pseudo-random stream: each 16-bit word is XORed with the top half of the next value.
export function xorStream (bytes: Uint8Array, seed: number) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let state = seed >>> 0

  for (let i = 0; i + 1 < bytes.length; i += 2) {
    state = (Math.imul(state, 0x41C64E6D) + 0x6073) >>> 0
    view.setUint16(i, view.getUint16(i, true) ^ (state >>> 16), true)
  }
}

export interface Pk7 {
  encryptionConstant: number
  personality: number
  // Trainer id (low 16 bits) and secret id (high 16 bits) of its original trainer.
  originalTrainerId: number
  // The national number: Gen 7 stores it directly.
  species: number
  form: number
  experience: number
  // Only the party stores it; a box Pokémon's comes from its experience.
  level: number | null
  nickname: string | null
  isShiny: boolean
  isEgg: boolean
  // The game that caught it: 30 Sun, 31 Moon, 32 Ultra Sun, 33 Ultra Moon; others came
  // from another game (Pokémon Bank, the Poké Transporter).
  originGame: number
  heldItemId: number
  // Which of the species' abilities: 1 or 2 for the usual ones, 4 for the hidden one.
  abilityNumber: number
  friendship: number
  // 0 to 24, Hardy to Quirky.
  nature: number
  // HP, Attack, Defense, Speed, Sp. Atk, Sp. Def.
  ivs: number[]
  evs: number[]
  moves: Array<{ id: number, pp: number, ppUps: number }>
}

/**
 * The Pokémon in these bytes (a box slot, or a party slot), 'empty' for an empty slot, or 'skip'
 * when its checksum fails.
 */
export function readPk7 (stored: Uint8Array): Pk7 | 'empty' | 'skip' {
  const view = new DataView(stored.buffer, stored.byteOffset, stored.byteLength)
  const encryptionConstant = view.getUint32(0, true)

  if (stored.subarray(0, BOX_PK7_SIZE).every((b) => b === 0)) return 'empty'

  // Decrypt, then put the blocks back in their own order.
  const encrypted = stored.slice(DATA_START, BOX_PK7_SIZE)
  xorStream(encrypted, encryptionConstant)
  const order = blockOrder(encryptionConstant)
  const data = new Uint8Array(BOX_PK7_SIZE)
  for (let block = 0; block < 4; block++) {
    const from = order[block] * BLOCK_SIZE
    data.set(encrypted.subarray(from, from + BLOCK_SIZE), DATA_START + block * BLOCK_SIZE)
  }

  const pkm = new DataView(data.buffer)
  let checksum = 0
  for (let i = DATA_START; i < BOX_PK7_SIZE; i += 2) checksum = (checksum + pkm.getUint16(i, true)) & 0xFFFF
  if (checksum !== view.getUint16(6, true)) return 'skip'

  const species = pkm.getUint16(0x08, true)
  if (species === 0) return 'empty'

  const personality = pkm.getUint32(0x18, true)
  const originalTrainerId = pkm.getUint32(0x0C, true)
  const ivWord = pkm.getUint32(0x74, true)
  const isNicknamed = (ivWord >>> 31) === 1

  // Gen 6 onwards: shiny when the IDs XOR both halves of the personality value is below 16.
  const shinyValue = (originalTrainerId & 0xFFFF) ^ (originalTrainerId >>> 16) ^ (personality & 0xFFFF) ^ (personality >>> 16)

  let level: number | null = null
  if (stored.length >= PARTY_PK7_SIZE) {
    const party = stored.slice(BOX_PK7_SIZE, PARTY_PK7_SIZE)
    xorStream(party, encryptionConstant)
    level = party[4]
  }

  const ppUps = [0x66, 0x67, 0x68, 0x69].map((at) => pkm.getUint8(at))

  return {
    encryptionConstant,
    personality,
    originalTrainerId,
    species,
    form: pkm.getUint8(0x1D) >>> 3,
    experience: pkm.getUint32(0x10, true),
    level,
    nickname: isNicknamed ? readUtf16(data, 0x40, 0x1A) : null,
    isShiny: shinyValue < 16,
    isEgg: ((ivWord >>> 30) & 1) === 1,
    originGame: pkm.getUint8(0xDF),
    heldItemId: pkm.getUint16(0x0A, true),
    abilityNumber: pkm.getUint8(0x15),
    // Towards whoever has it now: its original trainer, or (after a trade) the one handling it.
    friendship: pkm.getUint8(pkm.getUint8(0x93) === 0 ? 0xCA : 0xA2),
    nature: pkm.getUint8(0x1C),
    ivs: Array.from({ length: 6 }, (_, i) => (ivWord >>> (i * 5)) & 31),
    evs: Array.from({ length: 6 }, (_, i) => pkm.getUint8(0x1E + i)),
    moves: [0x5A, 0x5C, 0x5E, 0x60].flatMap((at, i) => {
      const id = pkm.getUint16(at, true)
      return id === 0 ? [] : [{ id, pp: pkm.getUint8(0x62 + i), ppUps: ppUps[i] }]
    })
  }
}

/** Text as Gen 6 and 7 store it: UTF-16, ended by a 0. */
export function readUtf16 (bytes: Uint8Array, offset: number, size: number): string {
  const view = new DataView(bytes.buffer, bytes.byteOffset + offset, size)
  let text = ''
  for (let i = 0; i + 1 < size; i += 2) {
    const code = view.getUint16(i, true)
    if (code === 0) break
    text += String.fromCharCode(code)
  }
  return text
}
