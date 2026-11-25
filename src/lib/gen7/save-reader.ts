// Reads a Gen 7 save (Sun, Moon, Ultra Sun, Ultra Moon): the game's "main" file, as Checkpoint
// or JKSM copy it from a console, or as the Azahar app keeps it. Follows the publicly
// documented layout, not any existing save editor's code. PokeHub only reads these saves.
//
// The save is a row of blocks, each starting on a 0x200 boundary, and ends in a table giving
// each block's length, id and checksum. Positions inside the blocks come from documentation and
// wait on a real save to confirm them, as Ruby's and Emerald's did.

import { BOX_PK7_SIZE, PARTY_PK7_SIZE, readPk7, readUtf16, type Pk7 } from './pk7.ts'

export type Gen7Game = 'sm' | 'usum'

export const GEN7_SAVE_SIZES: Record<Gen7Game, number> = { sm: 0x6BE00, usum: 0x6CC00 }

export const GEN7_GAME_NAMES: Record<Gen7Game, string> = {
  sm: 'Sun/Moon',
  usum: 'Ultra Sun/Ultra Moon'
}

const BLOCK_ALIGNMENT = 0x200
const BLOCK_TABLE_ENTRY = 8

// The blocks PokeHub reads, by id; the same ids in all four games.
const BLOCKS = {
  myStatus: 3,
  party: 4,
  pokedex: 6,
  misc: 9,
  boxes: 14,
  playTime: 16
} as const

// What those blocks must measure, as a check that the table was read right. The Pokédex's
// length differs between the games, so it's checked by its magic number instead.
const EXPECTED_LENGTHS: Partial<Record<number, number>> = {
  [BLOCKS.myStatus]: 0xC0,
  [BLOCKS.party]: 0x61C,
  [BLOCKS.misc]: 0x200,
  [BLOCKS.boxes]: 0x36600,
  [BLOCKS.playTime]: 0x8
}

// The first block, the bag, measures the same in all four games: the table starts there.
const FIRST_BLOCK_LENGTH = 0xDE0

const PARTY_COUNT_OFFSET = 6 * PARTY_PK7_SIZE
export const BOX_COUNT = 32
export const BOX_SLOTS = 30

const POKEDEX_MAGIC = 0x2F120F17
const POKEDEX_OWNED_OFFSET = 0x88
const POKEDEX_SEEN_SIZE = 0x8C
const POKEDEX_SPECIES: Record<Gen7Game, number> = { sm: 802, usum: 807 }

export class Gen7SaveError extends Error {}

export interface Gen7Block {
  id: number
  offset: number
  length: number
  checksum: number
}

export interface Gen7Pokemon extends Pk7 {
  location: 'party' | 'box'
  // 0 is box 1, slot 1, for box Pokémon.
  boxSlot: number | null
}

export interface Gen7Save {
  game: Gen7Game
  // What the save says it is: 30 Sun, 31 Moon, 32 Ultra Sun, 33 Ultra Moon.
  version: number
  playerName: string
  // Trainer id (low 16 bits) and secret id (high 16 bits).
  trainerId: number
  money: number
  playTimeSeconds: number
  // Null when the Pokédex block doesn't look as documented, rather than a wrong count.
  pokedex: { seen: number, owned: number } | null
  pokemon: Gen7Pokemon[]
  // Eggs and entries that failed their checksum.
  skipped: number
}

export function readGen7Save (file: ArrayBuffer): Gen7Save {
  const bytes = new Uint8Array(file)
  const view = new DataView(file)
  const game = gameForSize(file.byteLength)
  const blocks = readBlockTable(bytes)

  const block = (id: number) => {
    const found = blocks.find((b) => b.id === id)
    if (!found) throw new Gen7SaveError('Esse save está incompleto.')
    if (checksum(bytes.subarray(found.offset, found.offset + found.length)) !== found.checksum) {
      throw new Gen7SaveError('Esse save está corrompido (a soma de verificação não bate).')
    }
    return found
  }

  const status = block(BLOCKS.myStatus)
  const misc = block(BLOCKS.misc)
  const playTime = block(BLOCKS.playTime)
  const party = block(BLOCKS.party)
  const boxes = block(BLOCKS.boxes)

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

  const partyCount = Math.min(view.getUint8(party.offset + PARTY_COUNT_OFFSET), 6)
  for (let i = 0; i < partyCount; i++) {
    const start = party.offset + i * PARTY_PK7_SIZE
    collect(bytes.subarray(start, start + PARTY_PK7_SIZE), 'party', null)
  }

  for (let i = 0; i < BOX_COUNT * BOX_SLOTS; i++) {
    const start = boxes.offset + i * BOX_PK7_SIZE
    collect(bytes.subarray(start, start + BOX_PK7_SIZE), 'box', i)
  }

  return {
    game,
    version: view.getUint8(status.offset + 0x04),
    playerName: readUtf16(bytes, status.offset + 0x38, 0x1A),
    trainerId: view.getUint32(status.offset, true),
    money: view.getUint32(misc.offset + 0x04, true),
    playTimeSeconds: view.getUint16(playTime.offset, true) * 3600 +
      view.getUint8(playTime.offset + 2) * 60 +
      view.getUint8(playTime.offset + 3),
    pokedex: readPokedex(bytes, blocks, game),
    pokemon,
    skipped
  }
}

function gameForSize (size: number): Gen7Game {
  const game = (Object.keys(GEN7_SAVE_SIZES) as Gen7Game[]).find((g) => GEN7_SAVE_SIZES[g] === size)
  if (!game) {
    throw new Gen7SaveError('Esse arquivo não é um save de Sun, Moon, Ultra Sun ou Ultra Moon. Envie o arquivo "main" do jogo.')
  }
  return game
}

/**
 * The block table at the end of the save. It's found by its shape rather than a fixed position:
 * entries of 8 bytes (length, id, checksum) numbered 0, 1, 2..., the first one the bag.
 */
export function readBlockTable (bytes: Uint8Array): Gen7Block[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const tail = bytes.length - BLOCK_ALIGNMENT

  for (let start = tail; start + BLOCK_TABLE_ENTRY * 2 <= bytes.length; start += 2) {
    if (view.getUint32(start, true) !== FIRST_BLOCK_LENGTH || view.getUint16(start + 4, true) !== 0) continue

    const blocks: Gen7Block[] = []
    let offset = 0

    for (let at = start; at + BLOCK_TABLE_ENTRY <= bytes.length; at += BLOCK_TABLE_ENTRY) {
      const id = view.getUint16(at + 4, true)
      const length = view.getUint32(at, true)
      if (id !== blocks.length || length === 0 || offset + length > tail) break

      blocks.push({ id, offset, length, checksum: view.getUint16(at + 6, true) })
      offset += Math.ceil(length / BLOCK_ALIGNMENT) * BLOCK_ALIGNMENT
    }

    const fits = Object.entries(EXPECTED_LENGTHS).every(([id, length]) => blocks[Number(id)]?.length === length)
    if (fits) return blocks
  }

  throw new Gen7SaveError('Não deu para ler esse save: o formato não é o esperado de Sun, Moon, Ultra Sun ou Ultra Moon.')
}

function readPokedex (bytes: Uint8Array, blocks: Gen7Block[], game: Gen7Game): Gen7Save['pokedex'] {
  const dex = blocks.find((b) => b.id === BLOCKS.pokedex)
  if (!dex) return null

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (view.getUint32(dex.offset, true) !== POKEDEX_MAGIC) return null

  const flag = (at: number, index: number) => ((bytes[at + (index >> 3)] >> (index & 7)) & 1) === 1
  const owned = dex.offset + POKEDEX_OWNED_OFFSET
  // Seen is kept four times over (male, female, and each shiny), each as big as owned's.
  const seenRegions = [1, 2, 3, 4].map((n) => owned + n * POKEDEX_SEEN_SIZE)

  let seenCount = 0
  let ownedCount = 0
  for (let i = 0; i < POKEDEX_SPECIES[game]; i++) {
    if (flag(owned, i)) ownedCount++
    if (seenRegions.some((region) => flag(region, i))) seenCount++
  }

  return { seen: seenCount, owned: ownedCount }
}

// Each block's checksum: CRC-16 (reflected 0xA001, starting at 0xFFFF), inverted.
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let crc = n
  for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? (crc >>> 1) ^ 0xA001 : crc >>> 1
  return crc
})

export function checksum (bytes: Uint8Array): number {
  let crc = 0xFFFF
  for (const byte of bytes) crc = CRC_TABLE[(byte ^ crc) & 0xFF] ^ (crc >>> 8)
  return ~crc & 0xFFFF
}
