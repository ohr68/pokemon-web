// Changes the Pokémon in a Generation III save's PC boxes. Only the latest of the save's two
// copies is changed, in place, so the game loads it as before; each PC section touched gets
// its checksum recomputed, or the game would reject the save.

import {
  BOX_POKEMON_SIZE,
  findLatestSlot,
  FIRST_PC_SECTION,
  FOOTER_CHECKSUM,
  Gen3SaveError,
  isEmptySlot,
  LAST_PC_SECTION,
  LAST_PC_SECTION_DATA_SIZE,
  PC_CAPACITY,
  PC_POKEMON_OFFSET,
  readPcBuffer,
  SECTION_DATA_SIZE,
  type Slot
} from './save-reader.ts'

export class Gen3SaveWriter {
  private readonly file: ArrayBuffer
  private readonly slot: Slot
  private readonly pc: Uint8Array

  constructor (save: ArrayBuffer) {
    this.file = save.slice(0)

    const slot = findLatestSlot(this.file)
    if (!slot) throw new Gen3SaveError('No valid save found. Save the game in the game first.')

    this.slot = slot
    this.pc = readPcBuffer(this.file, slot)
  }

  /** PC positions without a Pokémon, from box 1, slot 1. */
  freeSlots (): number[] {
    const free: number[] = []

    for (let i = 0; i < PC_CAPACITY; i++) {
      if (isEmptySlot(this.slotBytes(i))) free.push(i)
    }

    return free
  }

  /** Puts a Pokémon (80 bytes, as stored in a box) at a PC position, or empties it. */
  setSlot (index: number, pokemon: Uint8Array | null) {
    if (index < 0 || index >= PC_CAPACITY) throw new Gen3SaveError(`There is no PC position ${index}.`)

    this.pc.set(pokemon ?? new Uint8Array(BOX_POKEMON_SIZE), PC_POKEMON_OFFSET + index * BOX_POKEMON_SIZE)
  }

  /** The changed save: the PC buffer goes back into its sections, with fresh checksums. */
  toArrayBuffer (): ArrayBuffer {
    const view = new DataView(this.file)
    let offset = 0

    for (let id = FIRST_PC_SECTION; id <= LAST_PC_SECTION; id++) {
      const section = this.slot.sections.get(id)!
      const size = id === LAST_PC_SECTION ? LAST_PC_SECTION_DATA_SIZE : SECTION_DATA_SIZE

      new Uint8Array(this.file, section, size).set(this.pc.subarray(offset, offset + size))
      view.setUint16(section + FOOTER_CHECKSUM, sectionChecksum(view, section, size), true)
      offset += size
    }

    return this.file.slice(0)
  }

  private slotBytes (index: number): Uint8Array {
    const start = PC_POKEMON_OFFSET + index * BOX_POKEMON_SIZE
    return this.pc.subarray(start, start + BOX_POKEMON_SIZE)
  }
}

/**
 * The 32-bit sum of the section's data, read as 32-bit words, folded into 16 bits.
 */
export function sectionChecksum (view: DataView, section: number, size: number): number {
  let sum = 0
  for (let i = 0; i < size; i += 4) sum = (sum + view.getUint32(section + i, true)) >>> 0

  return ((sum >>> 16) + (sum & 0xFFFF)) & 0xFFFF
}

/** Box and slot as the game shows them (1-based), for a PC position. */
export function boxPosition (index: number): { box: number, slot: number } {
  return { box: Math.floor(index / 30) + 1, slot: (index % 30) + 1 }
}
