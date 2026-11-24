import { describe, expect, it } from 'vitest'
import { encodePk3, personalityFor } from './pk3.ts'
import { findLatestSlot, readGen3Save } from './save-reader.ts'
import { boxPosition, Gen3SaveWriter, sectionChecksum } from './save-writer.ts'
import { encodeText } from './text.ts'
import { movesAtLevel, speciesDisplayName } from './box-transfer.ts'

// Like the reader's tests, this checks the writer against the documented format with a
// synthetic save; a real save in the game is the final test.

const TRAINER_ID = ((54321 << 16) | 12345) >>> 0

// An empty save: both copies valid, the newer one (B) stored with its sections rotated.
function emptySave (): ArrayBuffer {
  const file = new Uint8Array(0x20000)
  const view = new DataView(file.buffer)

  for (const [base, saveIndex, rotation] of [[0, 1, 0], [0xE000, 2, 5]]) {
    for (let id = 0; id < 14; id++) {
      const offset = base + ((id + rotation) % 14) * 0x1000
      view.setUint16(offset + 0xFF4, id, true)
      view.setUint32(offset + 0xFF8, 0x08012025, true)
      view.setUint32(offset + 0xFFC, saveIndex, true)
    }
  }

  const trainer = 0xE000 + 5 * 0x1000
  file.set(encodeText('RED', 8), trainer)
  view.setUint32(trainer + 0x0A, TRAINER_ID, true)
  view.setUint32(trainer + 0xAC, 1, true)

  return file.buffer
}

function charmander (personality: number) {
  return encodePk3({
    personality,
    originalTrainerId: TRAINER_ID,
    originalTrainerName: 'RED',
    originalTrainerIsFemale: false,
    nickname: 'CHARMANDER',
    gen3Species: 4,
    experience: 135,
    friendship: 70,
    moves: [{ id: 10, pp: 35 }, { id: 45, pp: 40 }],
    ivs: [31, 0, 15, 7, 20, 1],
    metLevel: 5,
    metLocation: 0x58,
    originGame: 4
  })
}

describe('Gen3SaveWriter', () => {
  it('writes Pokémon into free PC slots that read back as written', () => {
    const writer = new Gen3SaveWriter(emptySave())
    const shiny = personalityFor(TRAINER_ID, true)

    expect(writer.freeSlots()).toHaveLength(420)

    writer.setSlot(0, charmander(shiny))
    writer.setSlot(31, charmander(personalityFor(TRAINER_ID, false)))
    const save = readGen3Save(writer.toArrayBuffer())

    expect(save.skipped).toBe(0)
    expect(save.pokemon).toEqual([
      expect.objectContaining({ gen3Species: 4, experience: 135, nickname: 'CHARMANDER', isShiny: true, boxSlot: 0, originalTrainerId: TRAINER_ID, originGame: 4 }),
      expect.objectContaining({ gen3Species: 4, isShiny: false, boxSlot: 31 })
    ])
    expect(boxPosition(31)).toEqual({ box: 2, slot: 2 })
  })

  it('keeps every PC section checksum valid and leaves the older copy alone', () => {
    const original = emptySave()
    const writer = new Gen3SaveWriter(original)
    writer.setSlot(419, charmander(personalityFor(TRAINER_ID, false)))
    const written = writer.toArrayBuffer()
    const view = new DataView(written)
    const slot = findLatestSlot(written)!

    for (let id = 5; id <= 13; id++) {
      const section = slot.sections.get(id)!
      const size = id === 13 ? 2000 : 3968
      expect(view.getUint16(section + 0xFF6, true)).toBe(sectionChecksum(view, section, size))
    }

    expect(new Uint8Array(written, 0, 0xE000)).toEqual(new Uint8Array(original, 0, 0xE000))
  })

  it('empties a slot', () => {
    const writer = new Gen3SaveWriter(emptySave())
    writer.setSlot(3, charmander(1))
    const withOne = new Gen3SaveWriter(writer.toArrayBuffer())
    withOne.setSlot(3, null)

    expect(readGen3Save(withOne.toArrayBuffer()).pokemon).toEqual([])
  })
})

describe('new Pokémon', () => {
  it('knows the last four moves learned by its level', () => {
    const species = {
      gen3Index: 4,
      speciesId: 4,
      name: 'charmander',
      growthRate: 'medium-slow',
      levelUpMoves: [
        { level: 1, moveId: 10 }, { level: 1, moveId: 45 }, { level: 7, moveId: 52 },
        { level: 13, moveId: 232 }, { level: 19, moveId: 108 }, { level: 25, moveId: 184 }
      ]
    }
    const pp = new Map([[10, 35], [45, 40], [52, 25], [232, 35], [108, 20], [184, 10]])

    expect(movesAtLevel(species, 5, pp).map((m) => m.id)).toEqual([10, 45])
    expect(movesAtLevel(species, 20, pp)).toEqual([
      { id: 45, pp: 40 }, { id: 52, pp: 25 }, { id: 232, pp: 35 }, { id: 108, pp: 20 }
    ])
  })

  it('is named after its species like the game does', () => {
    expect(speciesDisplayName('charmander')).toBe('CHARMANDER')
    expect(speciesDisplayName('nidoran-f')).toBe('NIDORAN♀')
    expect(speciesDisplayName('mr-mime')).toBe('MR. MIME')
  })

  it('is shiny only when asked', () => {
    for (let i = 0; i < 50; i++) {
      const shiny = personalityFor(TRAINER_ID, true)
      const plain = personalityFor(TRAINER_ID, false)
      const value = (p: number) => (TRAINER_ID & 0xFFFF) ^ (TRAINER_ID >>> 16) ^ (p & 0xFFFF) ^ (p >>> 16)
      expect(value(shiny)).toBeLessThan(8)
      expect(value(plain)).toBeGreaterThanOrEqual(8)
    }
  })
})
