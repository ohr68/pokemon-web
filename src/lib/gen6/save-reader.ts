// Reads a Gen 6 save from X or Y: the game's "main" file, as the PokeHub Sync app, Checkpoint or
// JKSM copy it from a console, or as the Azahar app keeps it. Follows the publicly documented
// layout, not any existing save editor's code. PokeHub only reads these saves.
//
// As in Gen 7, the save is a row of blocks, each starting on a 0x200 boundary, with a table at
// the end giving each block's length, id and checksum. The Pokémon are Gen 7's format (pk6 and
// pk7 share it), so their decoder is shared.

import { BOX_PK7_SIZE, PARTY_PK7_SIZE, readPk7, readUtf16 } from '@/lib/gen7/pk7.ts'
import type { Gen7Pokemon } from '@/lib/gen7/save-reader.ts'

export const XY_SAVE_SIZE = 0x65600

const BLOCK_ALIGNMENT = 0x200
const BLOCK_TABLE_ENTRY = 8

// Where X and Y keep what PokeHub reads. The blocks are found in the table by where they start,
// and the ones with a known length are checked by it too.
const BLOCKS = {
  playTime: { offset: 0x01800, length: 0x8 },
  misc: { offset: 0x04200, length: null },
  myStatus: { offset: 0x14000, length: null },
  party: { offset: 0x14200, length: 0x61C },
  pokedex: { offset: 0x15000, length: null },
  boxes: { offset: 0x22600, length: 0x34AD0 }
} as const

type BlockName = keyof typeof BLOCKS

const PARTY_COUNT_OFFSET = 6 * PARTY_PK7_SIZE
export const XY_BOX_COUNT = 31
const BOX_SLOTS = 30

// Caught first, then seen four times over (male, female, and each shiny), each 0x60 bytes.
const POKEDEX_OWNED_OFFSET = 0x8
const POKEDEX_REGION_SIZE = 0x60
const POKEDEX_SPECIES = 721

export class Gen6SaveError extends Error {}

export interface Gen6Block {
  id: number
  offset: number
  length: number
  checksum: number
}

export interface Gen6Save {
  game: 'xy'
  // What the save says it is: 24 X, 25 Y.
  version: number
  playerName: string
  // Trainer id (low 16 bits) and secret id (high 16 bits).
  trainerId: number
  money: number
  playTimeSeconds: number
  // Kalos's eight gym badges, in the games' order (Bug first).
  badges: boolean[]
  pokedex: { seen: number, owned: number }
  pokemon: Gen7Pokemon[]
  // Eggs and entries that failed their checksum.
  skipped: number
}

export function readGen6Save (file: ArrayBuffer): Gen6Save {
  if (file.byteLength !== XY_SAVE_SIZE) {
    throw new Gen6SaveError('Esse arquivo não é um save de X ou Y. Envie o arquivo "main" do jogo.')
  }

  const bytes = new Uint8Array(file)
  const view = new DataView(file)
  const blocks = readGen6BlockTable(bytes)

  const block = (name: BlockName) => {
    const found = blocks.find((b) => b.offset === BLOCKS[name].offset)
    if (!found) throw new Gen6SaveError('Esse save está incompleto.')
    if (gen6Checksum(bytes.subarray(found.offset, found.offset + found.length)) !== found.checksum) {
      throw new Gen6SaveError('Esse save está corrompido (a soma de verificação não bate).')
    }
    return found.offset
  }

  const status = block('myStatus')
  const misc = block('misc')
  const playTime = block('playTime')
  const party = block('party')
  const boxes = block('boxes')
  const dex = block('pokedex')

  const pokemon: Gen7Pokemon[] = []
  let skipped = 0

  const collect = (slot: Uint8Array, location: 'party' | 'box', boxSlot: number | null) => {
    const read = readPk7(slot)
    if (read === 'empty') return
    if (read === 'skip' || read.isEgg) {
      skipped++
      return
    }
    pokemon.push({ ...read, location, boxSlot })
  }

  const partyCount = Math.min(view.getUint8(party + PARTY_COUNT_OFFSET), 6)
  for (let i = 0; i < partyCount; i++) {
    const start = party + i * PARTY_PK7_SIZE
    collect(bytes.subarray(start, start + PARTY_PK7_SIZE), 'party', null)
  }

  for (let i = 0; i < XY_BOX_COUNT * BOX_SLOTS; i++) {
    const start = boxes + i * BOX_PK7_SIZE
    collect(bytes.subarray(start, start + BOX_PK7_SIZE), 'box', i)
  }

  return {
    game: 'xy',
    version: view.getUint8(status + 0x04),
    playerName: readUtf16(bytes, status + 0x48, 0x1A),
    trainerId: view.getUint32(status, true),
    money: view.getUint32(misc + 0x08, true),
    playTimeSeconds: view.getUint16(playTime, true) * 3600 + view.getUint8(playTime + 2) * 60 + view.getUint8(playTime + 3),
    badges: Array.from({ length: 8 }, (_, i) => ((view.getUint8(misc + 0x0C) >> i) & 1) === 1),
    pokedex: readPokedex(bytes, dex),
    pokemon,
    skipped
  }
}

/**
 * The block table at the end of the save, found by its shape: entries of 8 bytes (length, id,
 * checksum) numbered 0, 1, 2..., whose blocks land where X and Y keep the party and the boxes.
 */
export function readGen6BlockTable (bytes: Uint8Array): Gen6Block[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const tail = bytes.length - BLOCK_ALIGNMENT

  for (let start = tail; start + BLOCK_TABLE_ENTRY * 2 <= bytes.length; start += 2) {
    if (view.getUint16(start + 4, true) !== 0) continue

    const blocks: Gen6Block[] = []
    let offset = 0

    for (let at = start; at + BLOCK_TABLE_ENTRY <= bytes.length; at += BLOCK_TABLE_ENTRY) {
      const id = view.getUint16(at + 4, true)
      const length = view.getUint32(at, true)
      if (id !== blocks.length || length === 0 || offset + length > tail) break

      blocks.push({ id, offset, length, checksum: view.getUint16(at + 6, true) })
      offset += Math.ceil(length / BLOCK_ALIGNMENT) * BLOCK_ALIGNMENT
    }

    const fits = Object.values(BLOCKS).every((expected) =>
      blocks.some((b) => b.offset === expected.offset && (expected.length === null || b.length === expected.length)))
    if (fits) return blocks
  }

  throw new Gen6SaveError('Não deu para ler esse save: o formato não é o esperado de X ou Y.')
}

function readPokedex (bytes: Uint8Array, dex: number): Gen6Save['pokedex'] {
  const flag = (at: number, index: number) => ((bytes[at + (index >> 3)] >> (index & 7)) & 1) === 1
  const owned = dex + POKEDEX_OWNED_OFFSET
  const seenRegions = [1, 2, 3, 4].map((n) => owned + n * POKEDEX_REGION_SIZE)

  let seenCount = 0
  let ownedCount = 0
  for (let i = 0; i < POKEDEX_SPECIES; i++) {
    if (flag(owned, i)) ownedCount++
    if (seenRegions.some((region) => flag(region, i))) seenCount++
  }

  return { seen: seenCount, owned: ownedCount }
}

// Each block's checksum: CRC-16-CCITT (0x1021, starting at 0xFFFF, not reflected).
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let crc = n << 8
  for (let bit = 0; bit < 8; bit++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF
  return crc
})

export function gen6Checksum (bytes: Uint8Array): number {
  let crc = 0xFFFF
  for (const byte of bytes) crc = (CRC_TABLE[((crc >>> 8) ^ byte) & 0xFF] ^ (crc << 8)) & 0xFFFF
  return crc
}
