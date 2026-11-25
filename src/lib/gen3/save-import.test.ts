import { describe, expect, it } from 'vitest'
import { GEN3_SAVE_SIZE, prepareImportedSave } from './save-import.ts'
import { Gen3SaveError } from './save-reader.ts'
import { encodeText } from './text.ts'

// A minimal valid save: both copies with their 14 sections; the newer one names its game.
function save (gameCode: number, extraBytes = 0): ArrayBuffer {
  const file = new Uint8Array(GEN3_SAVE_SIZE + extraBytes)
  const view = new DataView(file.buffer)

  for (const [base, index] of [[0, 1], [0xE000, 2]]) {
    for (let id = 0; id < 14; id++) {
      const offset = base + id * 0x1000
      view.setUint16(offset + 0xFF4, id, true)
      view.setUint32(offset + 0xFF8, 0x08012025, true)
      view.setUint32(offset + 0xFFC, index, true)
    }
  }

  file.set(encodeText('RED', 8), 0xE000)
  view.setUint32(0xE000 + 0x0A, (77 << 16) | 12345, true)
  view.setUint32(0xE000 + 0xAC, gameCode, true)

  return file.buffer
}

describe('prepareImportedSave', () => {
  it('accepts a FireRed/LeafGreen save and summarizes it', () => {
    const prepared = prepareImportedSave(save(1))

    expect(prepared.bytes.byteLength).toBe(GEN3_SAVE_SIZE)
    expect(prepared.summary).toEqual({ playerName: 'RED', trainerId: 12345, badges: 0, pokemon: 0 })
    expect(prepared.notes).toEqual([])
  })

  it('drops bytes an emulator added after the save', () => {
    const prepared = prepareImportedSave(save(1, 16))

    expect(prepared.bytes.byteLength).toBe(GEN3_SAVE_SIZE)
    expect(prepared.notes).toHaveLength(1)
  })

  it('takes the raw save out of a 3DS Virtual Console save', () => {
    const raw = new Uint8Array(save(1))
    const vc = new Uint8Array(0x200 + raw.length).fill(0xFF)
    const view = new DataView(vc.buffer)
    vc.set([0x2E, 0x53, 0x41, 0x56], 0) // ".SAV"
    view.setUint32(0x50, 0x200, true)
    view.setUint32(0x54, raw.length, true)
    vc.set(raw, 0x200)

    const prepared = prepareImportedSave(vc.buffer)

    expect(new Uint8Array(prepared.bytes)).toEqual(raw)
    expect(prepared.summary.playerName).toBe('RED')
    expect(prepared.notes[0]).toMatch(/Virtual Console/)
  })

  it('takes a Ruby/Sapphire save and says which family it is', () => {
    expect(prepareImportedSave(save(0)).family).toBe('rs')
    expect(prepareImportedSave(save(1)).family).toBe('frlg')
  })

  it("tells an Emerald save apart, for the game's family check", () => {
    expect(prepareImportedSave(save(0x5EC0_11D5)).family).toBe('e')
    expect(prepareImportedSave(save(0), 'e').family).toBe('e')
  })

  it('refuses files too small to be a FireRed save', () => {
    expect(() => prepareImportedSave(new ArrayBuffer(0x10000))).toThrow(Gen3SaveError)
  })

  it('refuses files that are not a Generation III save', () => {
    expect(() => prepareImportedSave(new ArrayBuffer(GEN3_SAVE_SIZE))).toThrow(/terceira geração/)
  })
})
