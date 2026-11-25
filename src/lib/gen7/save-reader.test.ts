import { describe, expect, it } from 'vitest'
import { blockOrder, BOX_PK7_SIZE, PARTY_PK7_SIZE, readPk7, xorStream } from './pk7.ts'
import { checksum, GEN7_SAVE_SIZES, readGen7Save, type Gen7Game } from './save-reader.ts'
import { isFromOtherGen7Game, isGen7Game, readGen7GameSave } from './save-games.ts'
import { gen7CatchKeyFor } from './save-sync.ts'

// Written out here, so a mistake in the reader doesn't hide itself: Sun/Moon's first 17
// blocks, by id, and where PokeHub reads inside them.
const BLOCK_LENGTHS = [0xDE0, 0x7C, 0x14, 0xC0, 0x61C, 0xE00, 0xF78, 0x228, 0x104, 0x200, 0x50, 0x4, 0x58, 0x5E6, 0x36600, 0x572C, 0x8]
const MY_STATUS = 3
const PARTY = 4
const POKEDEX = 6
const MISC = 9
const BOXES = 14
const PLAY_TIME = 16

interface TestPokemon {
  encryptionConstant: number
  personality: number
  trainerId: number
  species: number
  experience?: number
  level?: number
  nickname?: string
  originGame?: number
  isEgg?: boolean
}

function utf16 (text: string, size: number) {
  const bytes = new Uint8Array(size)
  const view = new DataView(bytes.buffer)
  ;[...text].forEach((char, i) => view.setUint16(i * 2, char.charCodeAt(0), true))
  return bytes
}

// A Pokémon as the games store it: checksummed, shuffled, then encrypted.
function encodePk7 (p: TestPokemon, party: boolean): Uint8Array {
  const plain = new Uint8Array(BOX_PK7_SIZE)
  const view = new DataView(plain.buffer)
  view.setUint32(0, p.encryptionConstant, true)
  view.setUint16(0x08, p.species, true)
  view.setUint32(0x0C, p.trainerId, true)
  view.setUint32(0x10, p.experience ?? 135, true)
  view.setUint32(0x18, p.personality, true)
  view.setUint8(0x1C, 3)
  view.setUint8(0x1E, 4)
  if (p.nickname) plain.set(utf16(p.nickname, 0x1A), 0x40)
  view.setUint16(0x5A, 33, true)
  view.setUint8(0x62, 35)
  view.setUint32(0x74, (31 | (p.nickname ? 1 << 31 : 0) | (p.isEgg ? 1 << 30 : 0)) >>> 0, true)
  view.setUint8(0xDF, p.originGame ?? 30)

  let sum = 0
  for (let i = 8; i < BOX_PK7_SIZE; i += 2) sum = (sum + view.getUint16(i, true)) & 0xFFFF
  view.setUint16(6, sum, true)

  const stored = new Uint8Array(party ? PARTY_PK7_SIZE : BOX_PK7_SIZE)
  stored.set(plain.subarray(0, 8))
  const order = blockOrder(p.encryptionConstant)
  const shuffled = new Uint8Array(224)
  for (let block = 0; block < 4; block++) shuffled.set(plain.subarray(8 + block * 56, 8 + (block + 1) * 56), order[block] * 56)
  xorStream(shuffled, p.encryptionConstant)
  stored.set(shuffled, 8)

  if (party) {
    const extra = new Uint8Array(PARTY_PK7_SIZE - BOX_PK7_SIZE)
    extra[4] = p.level ?? 5
    xorStream(extra, p.encryptionConstant)
    stored.set(extra, BOX_PK7_SIZE)
  }
  return stored
}

interface TestSave {
  game?: Gen7Game
  version?: number
  trainerId?: number
  name?: string
  money?: number
  playTime?: [number, number, number]
  party?: TestPokemon[]
  box?: Array<[slot: number, pokemon: TestPokemon]>
  seen?: number[]
  owned?: number[]
  pokedexMagic?: number
}

function buildSave (options: TestSave = {}) {
  const size = GEN7_SAVE_SIZES[options.game ?? 'sm']
  const file = new Uint8Array(size)
  const view = new DataView(file.buffer)

  const offsets: number[] = []
  let offset = 0
  for (const length of BLOCK_LENGTHS) {
    offsets.push(offset)
    offset += Math.ceil(length / 0x200) * 0x200
  }

  const status = offsets[MY_STATUS]
  view.setUint32(status, options.trainerId ?? ((54321 << 16) | 12345) >>> 0, true)
  view.setUint8(status + 4, options.version ?? 30)
  file.set(utf16(options.name ?? 'Otavio', 0x1A), status + 0x38)

  view.setUint32(offsets[MISC] + 4, options.money ?? 3000, true)

  const [h, m, s] = options.playTime ?? [1, 2, 3]
  view.setUint16(offsets[PLAY_TIME], h, true)
  view.setUint8(offsets[PLAY_TIME] + 2, m)
  view.setUint8(offsets[PLAY_TIME] + 3, s)

  const partyList = options.party ?? []
  partyList.forEach((p, i) => file.set(encodePk7(p, true), offsets[PARTY] + i * PARTY_PK7_SIZE))
  view.setUint8(offsets[PARTY] + 6 * PARTY_PK7_SIZE, partyList.length)

  for (const [slot, p] of options.box ?? []) file.set(encodePk7(p, false), offsets[BOXES] + slot * BOX_PK7_SIZE)

  const dex = offsets[POKEDEX]
  view.setUint32(dex, options.pokedexMagic ?? 0x2F120F17, true)
  const setFlag = (at: number, species: number) => { file[at + ((species - 1) >> 3)] |= 1 << ((species - 1) & 7) }
  for (const species of options.owned ?? []) setFlag(dex + 0x88, species)
  // Seen in the second region (female), to check every region counts.
  for (const species of options.seen ?? []) setFlag(dex + 0x88 + 2 * 0x8C, species)

  // The block table, a little way into the last 0x200 bytes, with every block's checksum.
  const table = size - 0x200 + 0x14
  BLOCK_LENGTHS.forEach((length, id) => {
    view.setUint32(table + id * 8, length, true)
    view.setUint16(table + id * 8 + 4, id, true)
    view.setUint16(table + id * 8 + 6, checksum(file.subarray(offsets[id], offsets[id] + length)), true)
  })

  return { file: file.buffer, offsets, table }
}

const trainerId = ((54321 << 16) | 12345) >>> 0

describe('readGen7Save', () => {
  it('reads the trainer, money, play time and Pokémon of a Sun save', () => {
    const { file } = buildSave({
      name: 'Otavio',
      money: 12345,
      playTime: [12, 34, 56],
      party: [{ encryptionConstant: 0x1234_5678, personality: 0xCAFE_F00D, trainerId, species: 722, level: 9, nickname: 'Owl' }],
      box: [[31, { encryptionConstant: 0x9ABC_DEF0, personality: 0x0BAD_BEEF, trainerId, species: 725, experience: 560, originGame: 31 }]]
    })

    const save = readGen7Save(file)

    expect(save).toMatchObject({ game: 'sm', version: 30, playerName: 'Otavio', trainerId, money: 12345, playTimeSeconds: 12 * 3600 + 34 * 60 + 56, skipped: 0 })
    expect(save.pokemon).toEqual([
      expect.objectContaining({ species: 722, level: 9, nickname: 'Owl', location: 'party', boxSlot: null, originGame: 30, isShiny: false }),
      expect.objectContaining({ species: 725, level: null, experience: 560, nickname: null, location: 'box', boxSlot: 31, originGame: 31 })
    ])
    expect(save.pokemon[0]).toMatchObject({ nature: 3, ivs: [31, 0, 0, 0, 0, 0], evs: [4, 0, 0, 0, 0, 0], moves: [{ id: 33, pp: 35, ppUps: 0 }] })
  })

  it('tells an Ultra Sun/Ultra Moon save by its size', () => {
    expect(readGen7Save(buildSave({ game: 'usum', version: 32 }).file)).toMatchObject({ game: 'usum', version: 32 })
  })

  it('counts a Pokémon as shiny below 16, as Gen 6 and 7 do', () => {
    // Trainer XOR secret id XOR both personality halves = 12: shiny here, not in Gen 3.
    const personality = ((0xD431 << 16) | ((12345 ^ 54321 ^ 0xD431 ^ 12) & 0xFFFF)) >>> 0
    const { file } = buildSave({ box: [[0, { encryptionConstant: 0x1111_2222, personality, trainerId, species: 25 }]] })

    expect(readGen7Save(file).pokemon[0].isShiny).toBe(true)
  })

  it('skips eggs and Pokémon whose checksum fails', () => {
    const { file, offsets } = buildSave({
      box: [
        [0, { encryptionConstant: 0x1111_2222, personality: 1, trainerId, species: 25, isEgg: true }],
        [1, { encryptionConstant: 0x3333_4444, personality: 2, trainerId, species: 26 }]
      ]
    })
    // Damage the second one, then fix its block's checksum so only the Pokémon is wrong.
    const bytes = new Uint8Array(file)
    bytes[offsets[BOXES] + BOX_PK7_SIZE + 0x40] ^= 0xFF
    const table = bytes.length - 0x200 + 0x14
    new DataView(file).setUint16(table + BOXES * 8 + 6, checksum(bytes.subarray(offsets[BOXES], offsets[BOXES] + 0x36600)), true)

    const save = readGen7Save(file)
    expect(save.pokemon).toEqual([])
    expect(save.skipped).toBe(2)
  })

  it('counts the Pokédex, seen in any of its four regions', () => {
    const { file } = buildSave({ owned: [1, 25, 802], seen: [1, 4, 25, 802] })

    expect(readGen7Save(file).pokedex).toEqual({ seen: 4, owned: 3 })
  })

  it("leaves the Pokédex out when its block doesn't look as documented", () => {
    expect(readGen7Save(buildSave({ pokedexMagic: 0 }).file).pokedex).toBeNull()
  })

  it('refuses a file of another size, a damaged block and a save without its table', () => {
    expect(() => readGen7Save(new ArrayBuffer(0x20000))).toThrow(/main/)

    const damaged = buildSave({ money: 500 })
    new Uint8Array(damaged.file)[damaged.offsets[MISC] + 4] ^= 0xFF
    expect(() => readGen7Save(damaged.file)).toThrow(/corrompido/)

    const noTable = buildSave()
    new Uint8Array(noTable.file).fill(0, noTable.table)
    expect(() => readGen7Save(noTable.file)).toThrow(/formato/)
  })
})

describe('checksum', () => {
  it('is CRC-16 (0xA001 from 0xFFFF), inverted', () => {
    // CRC-16/MODBUS of "123456789" is 0x4B37.
    expect(checksum(new TextEncoder().encode('123456789'))).toBe(~0x4B37 & 0xFFFF)
  })
})

describe('readPk7', () => {
  it('treats an all-zero slot as empty', () => {
    expect(readPk7(new Uint8Array(BOX_PK7_SIZE))).toBe('empty')
  })
})

describe('readGen7GameSave', () => {
  it("reads a game's own save, with or without the suggested pokemon- prefix", () => {
    expect(readGen7GameSave('pokemon-sun', buildSave({ version: 30 }).file).version).toBe(30)
    expect(readGen7GameSave('ultra-moon', buildSave({ game: 'usum', version: 33 }).file).version).toBe(33)
  })

  it('refuses a save from the other Sun/Moon version, or from the other pair', () => {
    expect(() => readGen7GameSave('pokemon-moon', buildSave({ version: 30 }).file)).toThrow('Esse save é de Sun, e este jogo é Moon.')
    expect(() => readGen7GameSave('pokemon-sun', buildSave({ game: 'usum', version: 32 }).file)).toThrow('Esse save é de Ultra Sun/Ultra Moon, e este jogo é Sun.')
  })
})

describe('Gen 7 games', () => {
  it('are known by slug, and tell their own catches from others', () => {
    expect(isGen7Game('pokemon-sun')).toBe(true)
    expect(isGen7Game('firered')).toBe(false)
    expect(isFromOtherGen7Game('pokemon-sun', { originGame: 30 })).toBe(false)
    // Moon's, and one brought from Gen 6 (X is 24) through Pokémon Bank.
    expect(isFromOtherGen7Game('pokemon-sun', { originGame: 31 })).toBe(true)
    expect(isFromOtherGen7Game('pokemon-sun', { originGame: 24 })).toBe(true)
  })

  it('key a Pokémon by its encryption constant and personality value', () => {
    expect(gen7CatchKeyFor({ encryptionConstant: 0x1234_5678, personality: 0xCAFE })).toBe('gen7-12345678-0000cafe')
  })
})
