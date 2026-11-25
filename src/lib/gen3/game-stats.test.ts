import { describe, expect, it } from 'vitest'
import { encodePk3, personalityFor } from './pk3.ts'
import { readGameStats } from './game-stats.ts'
import { readGen3Save } from './save-reader.ts'
import { Gen3SaveWriter } from './save-writer.ts'

const KEY = 0x1234ABCD
const TRAINER_ID = ((54321 << 16) | 12345) >>> 0

function save () {
  const file = new Uint8Array(0x20000)
  const view = new DataView(file.buffer)

  for (let id = 0; id < 14; id++) {
    const offset = id * 0x1000
    view.setUint16(offset + 0xFF4, id, true)
    view.setUint32(offset + 0xFF8, 0x08012025, true)
    view.setUint32(offset + 0xFFC, 1, true)
  }

  view.setUint32(0x0A, TRAINER_ID, true)
  view.setUint32(0xAC, 1, true)
  view.setUint32(0xF20, KEY, true)
  return { file, view }
}

describe('readGameStats', () => {
  it('reads play time, money, Pokédex and the counters', () => {
    const { file, view } = save()

    view.setUint16(0x0E, 2, true)
    view.setUint8(0x10, 38)
    view.setUint8(0x11, 50)
    view.setUint8(0x28, 0b101)
    view.setUint8(0x5C, 0b111111)
    view.setUint32(0x1000 + 0x290, (1480 ^ KEY) >>> 0, true)

    // Stats start at 0x1200 of the block, which is 0x280 into its second section.
    const stat = (index: number, value: number) => view.setUint32(0x2000 + 0x280 + index * 4, (value ^ KEY) >>> 0, true)
    stat(5, 1564)
    stat(7, 9)
    stat(8, 8)
    stat(9, 1)

    const stats = readGameStats(file.buffer)

    expect(stats.playTimeSeconds).toBe(2 * 3600 + 38 * 60 + 50)
    expect(stats.money).toBe(1480)
    expect(stats.pokedexOwned).toBe(2)
    expect(stats.pokedexSeen).toBe(6)
    expect(stats.counters).toMatchObject({ steps: 1564, totalBattles: 9, wildBattles: 8, trainerBattles: 1 })
  })

  it('reads a Ruby save, which keeps money and counters elsewhere and unencrypted', () => {
    const { file, view } = save()
    view.setUint32(0xAC, 0, true)

    view.setUint32(0x1000 + 0x490, 3000, true)
    // Stats start at 0x1540 of the block, which is 0x5C0 into its second section.
    view.setUint32(0x2000 + 0x5C0 + 5 * 4, 777, true)
    view.setUint32(0x2000 + 0x5C0 + 10 * 4, 1, true)

    const stats = readGameStats(file.buffer)

    expect(stats.money).toBe(3000)
    expect(stats.counters).toMatchObject({ steps: 777, hallOfFame: 1 })
  })

  it('reads an Emerald save, which keeps its counters after Ruby\'s and XORs them with the key at 0xAC', () => {
    const { file, view } = save()
    const key = 0x5EC0_11D5
    view.setUint32(0xAC, key, true)

    view.setUint32(0x1000 + 0x490, (3000 ^ key) >>> 0, true)
    // Stats start at 0x159C of the block, which is 0x61C into its second section.
    view.setUint32(0x2000 + 0x61C + 5 * 4, (321 ^ key) >>> 0, true)
    view.setUint32(0x2000 + 0x61C + 11 * 4, (2 ^ key) >>> 0, true)

    const stats = readGameStats(file.buffer, 'e')

    expect(stats.money).toBe(3000)
    expect(stats.counters).toMatchObject({ steps: 321, captures: 2 })
  })
})

describe('battle data', () => {
  it('reads moves, IVs and nature from a box Pokémon', () => {
    const personality = personalityFor(TRAINER_ID, false)
    const writer = new Gen3SaveWriter(save().file.buffer)

    writer.setSlot(0, encodePk3({
      personality,
      originalTrainerId: TRAINER_ID,
      originalTrainerName: 'RED',
      originalTrainerIsFemale: false,
      nickname: 'EEVEE',
      gen3Species: 133,
      experience: 135,
      friendship: 70,
      moves: [{ id: 33, pp: 35 }, { id: 39, pp: 30 }],
      ivs: [31, 0, 15, 7, 20, 1],
      metLevel: 5,
      metLocation: 0x58,
      originGame: 4
    }))

    const { battle } = readGen3Save(writer.toArrayBuffer()).pokemon[0]

    expect(battle.nature).toBe(personality % 25)
    expect(battle.friendship).toBe(70)
    expect(battle.moves).toEqual([{ id: 33, pp: 35, ppUps: 0 }, { id: 39, pp: 30, ppUps: 0 }])
    expect(battle.ivs).toEqual([31, 0, 15, 7, 20, 1])
    expect(battle.stats).toBeNull()
  })
})
