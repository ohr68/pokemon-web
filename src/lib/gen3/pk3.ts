// Builds a Generation III Pokémon as the game stores it in a PC box (80 bytes, "pk3"),
// following the publicly documented layout. Written from the format description, not from
// any existing save editor's code.
//
//   0x00 personality value      0x04 original trainer id (trainer id + secret id)
//   0x08 nickname (10)          0x12 language       0x13 flags
//   0x14 original trainer name (7)                  0x1B markings
//   0x1C checksum of the data   0x20 data: four 12-byte blocks, encrypted, ordered by the
//                                    personality value (Growth, Attacks, EVs, Misc)

import { BLOCK_ORDERS, BLOCK_SIZE, BOX_POKEMON_SIZE, DATA_OFFSET, DATA_SIZE } from './save-reader.ts'
import { encodeText } from './text.ts'

const NICKNAME_OFFSET = 0x08
const NICKNAME_SIZE = 10
const LANGUAGE_OFFSET = 0x12
const FLAGS_OFFSET = 0x13
const OT_NAME_OFFSET = 0x14
const OT_NAME_SIZE = 7
const CHECKSUM_OFFSET = 0x1C

const ENGLISH = 2
// Without this flag the game shows the Pokémon as a Bad Egg.
const HAS_SPECIES = 0x02

// Origins: where and how the Pokémon was met.
const POKE_BALL = 4
// FireRed/LeafGreen number Kanto places after Hoenn's; 0x58 is Pallet Town.
export const PALLET_TOWN = 0x58

export interface Pk3Move {
  id: number
  pp: number
}

export interface NewPk3 {
  personality: number
  // Trainer id in the low 16 bits, secret id in the high 16 bits.
  originalTrainerId: number
  originalTrainerName: Uint8Array | string
  originalTrainerIsFemale: boolean
  nickname: string
  gen3Species: number
  experience: number
  friendship: number
  moves: Pk3Move[]
  // HP, Attack, Defense, Speed, Sp. Atk, Sp. Def; 0 to 31 each.
  ivs: number[]
  metLevel: number
  metLocation: number
  // The game that caught it, as Gen 3 numbers them (4 FireRed, 5 LeafGreen).
  originGame: number
}

export function encodePk3 (pokemon: NewPk3): Uint8Array {
  const bytes = new Uint8Array(BOX_POKEMON_SIZE)
  const view = new DataView(bytes.buffer)

  view.setUint32(0x00, pokemon.personality, true)
  view.setUint32(0x04, pokemon.originalTrainerId, true)
  bytes.set(encodeText(pokemon.nickname, NICKNAME_SIZE), NICKNAME_OFFSET)
  bytes[LANGUAGE_OFFSET] = ENGLISH
  bytes[FLAGS_OFFSET] = HAS_SPECIES
  bytes.set(
    typeof pokemon.originalTrainerName === 'string'
      ? encodeText(pokemon.originalTrainerName, OT_NAME_SIZE)
      : pokemon.originalTrainerName.slice(0, OT_NAME_SIZE),
    OT_NAME_OFFSET
  )

  const data = new DataView(new ArrayBuffer(DATA_SIZE))
  const order = BLOCK_ORDERS[pokemon.personality % 24]
  const growth = order.indexOf('G') * BLOCK_SIZE
  const attacks = order.indexOf('A') * BLOCK_SIZE
  const misc = order.indexOf('M') * BLOCK_SIZE
  // EVs and contest stats stay 0, as for a newly met Pokémon.

  data.setUint16(growth, pokemon.gen3Species, true)
  data.setUint32(growth + 4, pokemon.experience, true)
  data.setUint8(growth + 9, pokemon.friendship)

  pokemon.moves.slice(0, 4).forEach((move, i) => {
    data.setUint16(attacks + i * 2, move.id, true)
    data.setUint8(attacks + 8 + i, move.pp)
  })

  data.setUint8(misc + 1, pokemon.metLocation)
  const origins = (pokemon.metLevel & 0x7F) |
    ((pokemon.originGame & 0xF) << 7) |
    (POKE_BALL << 11) |
    ((pokemon.originalTrainerIsFemale ? 1 : 0) << 15)
  data.setUint16(misc + 2, origins, true)
  // IVs take 5 bits each; bit 30 (egg) and 31 (second ability) stay 0.
  const ivs = pokemon.ivs.reduce((all, iv, i) => all | ((iv & 0x1F) << (i * 5)), 0) >>> 0
  data.setUint32(misc + 4, ivs, true)

  return seal(bytes, data)
}

/**
 * Stores the checksum of the plain data, then encrypts it: each 32-bit word XOR
 * (personality XOR original trainer id).
 */
function seal (bytes: Uint8Array, data: DataView): Uint8Array {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)

  let checksum = 0
  for (let i = 0; i < DATA_SIZE; i += 2) checksum = (checksum + data.getUint16(i, true)) & 0xFFFF
  view.setUint16(CHECKSUM_OFFSET, checksum, true)

  const key = (view.getUint32(0x00, true) ^ view.getUint32(0x04, true)) >>> 0
  for (let i = 0; i < DATA_SIZE; i += 4) {
    view.setUint32(DATA_OFFSET + i, (data.getUint32(i, true) ^ key) >>> 0, true)
  }

  return bytes
}

/**
 * A random personality value, shiny or not for the original trainer: shiny when trainer id
 * XOR secret id XOR both halves of the personality is below 8 (1 in 8192 at random).
 */
export function personalityFor (originalTrainerId: number, isShiny: boolean): number {
  const trainerHalves = (originalTrainerId & 0xFFFF) ^ (originalTrainerId >>> 16)

  if (isShiny) {
    const high = randomUint32() >>> 16
    const low = (trainerHalves ^ high ^ (randomUint32() & 0x7)) & 0xFFFF
    return ((high << 16) | low) >>> 0
  }

  let personality: number
  do {
    personality = randomUint32()
  } while ((trainerHalves ^ (personality & 0xFFFF) ^ (personality >>> 16)) < 8)

  return personality
}

export function randomIvs (): number[] {
  return Array.from({ length: 6 }, () => randomUint32() % 32)
}

export function randomUint32 (): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]
}
