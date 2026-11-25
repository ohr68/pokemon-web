import { describe, expect, it } from 'vitest'
import { addItemsToBag, MAX_STACK, readPocket, type BagItem } from './bag.ts'
import { findLatestSlot } from './save-reader.ts'
import { sectionChecksum } from './save-writer.ts'

const KEY = 0x1234ABCD
const LOW_KEY = KEY & 0xFFFF
const ITEMS = 0x310
const BALLS = 0x430

// One valid copy of a FireRed save: empty pockets hold the key, plus 13 Poké Balls.
function save (gameCode = 1) {
  const file = new Uint8Array(0x20000)
  const view = new DataView(file.buffer)

  for (let id = 0; id < 14; id++) {
    const offset = id * 0x1000
    view.setUint16(offset + 0xFF4, id, true)
    view.setUint32(offset + 0xFF8, 0x08012025, true)
    view.setUint32(offset + 0xFFC, 1, true)
  }

  view.setUint32(0xAC, gameCode, true)
  view.setUint32(0xF20, KEY, true)

  for (let i = 0; i < 42; i++) view.setUint16(0x1000 + ITEMS + i * 4 + 2, LOW_KEY, true)
  for (let i = 0; i < 13; i++) view.setUint16(0x1000 + BALLS + i * 4 + 2, LOW_KEY, true)

  view.setUint16(0x1000 + BALLS, 4, true)
  view.setUint16(0x1000 + BALLS + 2, 13 ^ LOW_KEY, true)

  return file.buffer
}

const item = (id: string, itemId: number, pocket: string, quantity: number): BagItem =>
  ({ id, itemId, itemName: id, pocket, quantity })

describe('addItemsToBag', () => {
  it('adds to an existing stack and to the first free slot', () => {
    const before = save()
    const result = addItemsToBag(before, [item('balls', 4, 'balls', 5), item('candy', 68, 'items', 3)])

    expect(result.added.map((i) => i.id)).toEqual(['balls', 'candy'])
    expect(readPocket(result.save, 'balls')).toEqual([{ itemId: 4, quantity: 18 }])
    expect(readPocket(result.save, 'items')).toEqual([{ itemId: 68, quantity: 3 }])
    expect(readPocket(before, 'balls')).toEqual([{ itemId: 4, quantity: 13 }])
  })

  it('keeps the section checksum valid and changes nothing outside the slots', () => {
    const before = new Uint8Array(save())
    const result = addItemsToBag(before.buffer, [item('candy', 68, 'items', 1)])
    const after = new Uint8Array(result.save)
    const view = new DataView(result.save)
    const section = findLatestSlot(result.save)!.sections.get(1)!

    expect(view.getUint16(section + 0xFF6, true)).toBe(sectionChecksum(view, section, 0xF80))

    const changed = after.reduce<number[]>((all, byte, i) => (byte !== before[i] ? [...all, i] : all), [])
    const allowed = (i: number) => (i >= 0x1000 + ITEMS && i < 0x1000 + ITEMS + 4) || i === 0x1FF6 || i === 0x1FF7
    expect(changed.every(allowed)).toBe(true)
  })

  it('reports what would pass the stack limit and still adds the rest', () => {
    const result = addItemsToBag(save(), [item('too-many', 4, 'balls', MAX_STACK), item('potion', 13, 'items', 1)])

    expect(result.notAdded.map((n) => n.item.id)).toEqual(['too-many'])
    expect(result.added.map((i) => i.id)).toEqual(['potion'])
    expect(readPocket(result.save, 'balls')).toEqual([{ itemId: 4, quantity: 13 }])
  })

  it('reports a full pocket', () => {
    let file = save()
    for (let id = 1; id <= 12; id++) file = addItemsToBag(file, [item(`b${id}`, 100 + id, 'balls', 1)]).save

    const result = addItemsToBag(file, [item('one-more', 200, 'balls', 1)])
    expect(result.notAdded[0].reason).toContain('espaço')
  })

  it("fills an Emerald save's own pockets, with the key kept at 0xAC", () => {
    const key = 0x5EC0_11D5
    const emerald = new Uint8Array(0x20000)
    const view = new DataView(emerald.buffer)
    for (let id = 0; id < 14; id++) {
      view.setUint16(id * 0x1000 + 0xFF4, id, true)
      view.setUint32(id * 0x1000 + 0xFF8, 0x08012025, true)
      view.setUint32(id * 0x1000 + 0xFFC, 1, true)
    }
    view.setUint32(0xAC, key, true)
    // Empty slots hold the key's low half, as in FireRed.
    for (let i = 0; i < 30; i++) view.setUint16(0x1000 + 0x560 + i * 4 + 2, key & 0xFFFF, true)
    for (let i = 0; i < 16; i++) view.setUint16(0x1000 + 0x650 + i * 4 + 2, key & 0xFFFF, true)

    const result = addItemsToBag(emerald.buffer, [item('potion', 13, 'items', 2), item('ball', 4, 'balls', 5)], 'e')
    const after = new DataView(result.save)

    expect(after.getUint16(0x1000 + 0x560, true)).toBe(13)
    expect(after.getUint16(0x1000 + 0x562, true)).toBe(2 ^ (key & 0xFFFF))
    expect(after.getUint16(0x1000 + 0x650, true)).toBe(4)
    expect(readPocket(result.save, 'balls', 'e')).toEqual([{ itemId: 4, quantity: 5 }])
  })

  it("fills a Ruby save's own pockets, without a key", () => {
    const ruby = new Uint8Array(0x20000)
    const view = new DataView(ruby.buffer)
    for (let id = 0; id < 14; id++) {
      view.setUint16(id * 0x1000 + 0xFF4, id, true)
      view.setUint32(id * 0x1000 + 0xFF8, 0x08012025, true)
      view.setUint32(id * 0x1000 + 0xFFC, 1, true)
    }
    view.setUint32(0xAC, 0, true)

    const result = addItemsToBag(ruby.buffer, [item('potion', 13, 'items', 2), item('ball', 4, 'balls', 5)])
    const after = new DataView(result.save)

    expect(after.getUint16(0x1000 + 0x560, true)).toBe(13)
    expect(after.getUint16(0x1000 + 0x562, true)).toBe(2)
    expect(after.getUint16(0x1000 + 0x600, true)).toBe(4)
    expect(after.getUint16(0x1000 + 0x602, true)).toBe(5)
    expect(readPocket(result.save, 'items')).toEqual([{ itemId: 13, quantity: 2 }])
  })
})
