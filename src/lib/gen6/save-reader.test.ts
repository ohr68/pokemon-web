import { describe, expect, it } from 'vitest'
import { BOX_PK7_SIZE, PARTY_PK7_SIZE } from '@/lib/gen7/pk7.ts'
import { encodePk7, utf16, type TestPokemon } from '@/lib/gen7/pk7-test-data.ts'
import { isConsoleGame, isFromOtherConsoleGame, readConsoleGameSave } from '@/lib/gen7/save-games.ts'
import { gen6Checksum, readGen6Save, XY_SAVE_SIZE } from './save-reader.ts'

// Written out here, so a mistake in the reader doesn't hide itself: where X and Y keep what
// PokeHub reads, with filler blocks between them so each lands where the games put it.
const LAYOUT = [
  { name: 'filler', length: 0x1800 },
  { name: 'playTime', length: 0x8 },
  { name: 'filler', length: 0x2800 },
  { name: 'misc', length: 0x130 },
  { name: 'filler', length: 0xFC00 },
  { name: 'myStatus', length: 0x170 },
  { name: 'party', length: 0x61C },
  { name: 'filler', length: 0x600 },
  { name: 'pokedex', length: 0x6A0 },
  { name: 'filler', length: 0xCE00 },
  { name: 'boxes', length: 0x34AD0 }
]

const EXPECTED_OFFSETS = { playTime: 0x1800, misc: 0x4200, myStatus: 0x14000, party: 0x14200, pokedex: 0x15000, boxes: 0x22600 }
const TABLE = XY_SAVE_SIZE - 0x200 + 0x10

interface TestSave {
  version?: number
  name?: string
  money?: number
  badges?: number
  playTime?: [number, number, number]
  party?: TestPokemon[]
  box?: Array<[slot: number, pokemon: TestPokemon]>
  seen?: number[]
  owned?: number[]
}

function buildSave (options: TestSave = {}) {
  const file = new Uint8Array(XY_SAVE_SIZE)
  const view = new DataView(file.buffer)

  const offsets: number[] = []
  let offset = 0
  for (const { length } of LAYOUT) {
    offsets.push(offset)
    offset += Math.ceil(length / 0x200) * 0x200
  }
  const at = (name: keyof typeof EXPECTED_OFFSETS) => {
    const found = offsets[LAYOUT.findIndex((b) => b.name === name)]
    expect(found).toBe(EXPECTED_OFFSETS[name])
    return found
  }

  const status = at('myStatus')
  view.setUint32(status, trainerId, true)
  view.setUint8(status + 4, options.version ?? 24)
  file.set(utf16(options.name ?? 'Otavio', 0x1A), status + 0x48)

  view.setUint32(at('misc') + 8, options.money ?? 3000, true)
  view.setUint8(at('misc') + 0xC, options.badges ?? 0)

  const [h, m, s] = options.playTime ?? [1, 2, 3]
  view.setUint16(at('playTime'), h, true)
  view.setUint8(at('playTime') + 2, m)
  view.setUint8(at('playTime') + 3, s)

  const party = options.party ?? []
  party.forEach((p, i) => file.set(encodePk7(p, true), at('party') + i * PARTY_PK7_SIZE))
  view.setUint8(at('party') + 6 * PARTY_PK7_SIZE, party.length)

  for (const [slot, p] of options.box ?? []) file.set(encodePk7(p, false), at('boxes') + slot * BOX_PK7_SIZE)

  const setFlag = (start: number, species: number) => { file[start + ((species - 1) >> 3)] |= 1 << ((species - 1) & 7) }
  for (const species of options.owned ?? []) setFlag(at('pokedex') + 0x8, species)
  // Seen in the third region (shiny male), to check every region counts.
  for (const species of options.seen ?? []) setFlag(at('pokedex') + 0x8 + 3 * 0x60, species)

  LAYOUT.forEach(({ length }, id) => {
    view.setUint32(TABLE + id * 8, length, true)
    view.setUint16(TABLE + id * 8 + 4, id, true)
    view.setUint16(TABLE + id * 8 + 6, gen6Checksum(file.subarray(offsets[id], offsets[id] + length)), true)
  })

  return { file: file.buffer, offsets: { misc: at('misc') } }
}

const trainerId = ((54321 << 16) | 12345) >>> 0

describe('readGen6Save', () => {
  it('reads the trainer, money, play time, badges and Pokémon of an X save', () => {
    const { file } = buildSave({
      money: 98765,
      playTime: [40, 5, 6],
      badges: 0b0000_0111,
      party: [{ encryptionConstant: 0x1234_5678, personality: 0xCAFE_F00D, trainerId, species: 650, level: 12, nickname: 'Chesp', originGame: 24 }],
      // The last slot of the 31st box.
      box: [[31 * 30 - 1, { encryptionConstant: 0x9ABC_DEF0, personality: 0x0BAD_BEEF, trainerId, species: 716, experience: 1_250_000, originGame: 24 }]]
    })

    const save = readGen6Save(file)

    expect(save).toMatchObject({ game: 'xy', version: 24, playerName: 'Otavio', trainerId, money: 98765, playTimeSeconds: 40 * 3600 + 5 * 60 + 6, skipped: 0 })
    expect(save.badges).toEqual([true, true, true, false, false, false, false, false])
    expect(save.pokemon).toEqual([
      expect.objectContaining({ species: 650, level: 12, nickname: 'Chesp', location: 'party', originGame: 24 }),
      expect.objectContaining({ species: 716, level: null, location: 'box', boxSlot: 929 })
    ])
  })

  it('reads friendship towards whoever has the Pokémon now', () => {
    const { file } = buildSave({
      box: [
        [0, { encryptionConstant: 0x1111_2222, personality: 1, trainerId, species: 25, friendship: 200 }],
        [1, { encryptionConstant: 0x3333_4444, personality: 2, trainerId, species: 26, friendship: 200, tradedFriendship: 90 }]
      ]
    })

    expect(readGen6Save(file).pokemon.map((p) => p.friendship)).toEqual([200, 90])
  })

  it('counts the Pokédex, seen in any of its four regions', () => {
    expect(readGen6Save(buildSave({ owned: [1, 650, 721], seen: [1, 4, 650, 721] }).file).pokedex).toEqual({ seen: 4, owned: 3 })
  })

  it('refuses a file of another size, a damaged block and a save without its table', () => {
    expect(() => readGen6Save(new ArrayBuffer(0x6BE00))).toThrow(/main/)

    const damaged = buildSave({ money: 500 })
    new Uint8Array(damaged.file)[damaged.offsets.misc + 8] ^= 0xFF
    expect(() => readGen6Save(damaged.file)).toThrow(/corrompido/)

    const noTable = buildSave()
    new Uint8Array(noTable.file).fill(0, TABLE)
    expect(() => readGen6Save(noTable.file)).toThrow(/formato/)
  })
})

describe('gen6Checksum', () => {
  it('is CRC-16-CCITT (0x1021 from 0xFFFF)', () => {
    // CRC-16/CCITT-FALSE of "123456789" is 0x29B1.
    expect(gen6Checksum(new TextEncoder().encode('123456789'))).toBe(0x29B1)
  })
})

describe('X and Y', () => {
  it('are 3DS games, each reading only its own save', () => {
    expect(isConsoleGame('pokemon-x')).toBe(true)
    expect(isConsoleGame('y')).toBe(true)
    expect(readConsoleGameSave('pokemon-x', buildSave({ version: 24 }).file).version).toBe(24)
    expect(() => readConsoleGameSave('pokemon-y', buildSave({ version: 24 }).file)).toThrow('Esse save é de X, e este jogo é Y.')
    expect(() => readConsoleGameSave('pokemon-sun', buildSave().file)).toThrow('Esse save é de X/Y, e este jogo é Sun.')
  })

  it('tell their own catches from ones brought from another game', () => {
    expect(isFromOtherConsoleGame('pokemon-x', { originGame: 24 })).toBe(false)
    // Y's, and one brought from Omega Ruby (26).
    expect(isFromOtherConsoleGame('pokemon-x', { originGame: 25 })).toBe(true)
    expect(isFromOtherConsoleGame('pokemon-x', { originGame: 26 })).toBe(true)
  })
})
