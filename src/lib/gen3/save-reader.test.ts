import { describe, expect, it } from 'vitest'
import { readGen3Save, Gen3SaveError } from './save-reader.ts'

// Builds a synthetic save following the same documented layout the reader expects, so the
// reader's offsets, decryption, block order and checksum are checked end to end. It only
// proves the reader matches this understanding of the format; a real save is the final test.

const SECTION_SIZE = 0x1000
const SLOT_B = 0xE000
const ORDERS = [
  'GAEM', 'GAME', 'GEAM', 'GEMA', 'GMAE', 'GMEA', 'AGEM', 'AGME', 'AEGM', 'AEMG', 'AMGE', 'AMEG',
  'EGAM', 'EGMA', 'EAGM', 'EAMG', 'EMGA', 'EMAG', 'MGAE', 'MGEA', 'MAGE', 'MAEG', 'MEGA', 'MEAG'
]

interface TestPokemon {
  personality: number
  trainerId: number
  species: number
  experience: number
  nickname: string
  level?: number
  isEgg?: boolean
  corruptChecksum?: boolean
}

function encodeText (text: string, length: number): Uint8Array {
  const bytes = new Uint8Array(length).fill(0xFF)
  ;[...text].forEach((char, i) => {
    const code = char.charCodeAt(0)
    if (char >= 'A' && char <= 'Z') bytes[i] = 0xBB + code - 65
    else if (char >= 'a' && char <= 'z') bytes[i] = 0xD5 + code - 97
    else if (char >= '0' && char <= '9') bytes[i] = 0xA1 + code - 48
    else bytes[i] = 0x00
  })
  return bytes
}

function encodePokemon (p: TestPokemon, size: 80 | 100): Uint8Array {
  const bytes = new Uint8Array(size)
  const view = new DataView(bytes.buffer)
  view.setUint32(0, p.personality, true)
  view.setUint32(4, p.trainerId, true)
  bytes.set(encodeText(p.nickname, 10), 0x08)

  const data = new DataView(new ArrayBuffer(48))
  const order = ORDERS[p.personality % 24]
  const growth = order.indexOf('G') * 12
  const misc = order.indexOf('M') * 12
  data.setUint16(growth, p.species, true)
  data.setUint32(growth + 4, p.experience, true)
  data.setUint32(misc + 4, p.isEgg ? 1 << 30 : 0, true)

  let checksum = 0
  for (let i = 0; i < 48; i += 2) checksum = (checksum + data.getUint16(i, true)) & 0xFFFF
  view.setUint16(0x1C, p.corruptChecksum ? checksum ^ 1 : checksum, true)

  const key = (p.personality ^ p.trainerId) >>> 0
  for (let i = 0; i < 48; i += 4) view.setUint32(0x20 + i, (data.getUint32(i, true) ^ key) >>> 0, true)

  if (size === 100) bytes[0x54] = p.level ?? 1
  return bytes
}

// Where each family keeps the party and the badge flags, written out here so a mistake in
// layout.ts doesn't hide itself.
const FAMILIES = {
  frlg: { gameCode: 1, teamSize: 0x34, team: 0x38, flags: 0xEE0, firstBadge: 0x820 },
  rs: { gameCode: 0, teamSize: 0x234, team: 0x238, flags: 0x1220, firstBadge: 0x807 },
  // Emerald writes a random security key where the others write their game code.
  e: { gameCode: 0x5EC0_11D5, teamSize: 0x234, team: 0x238, flags: 0x1270, firstBadge: 0x867 }
}

function buildSave (options: { trainerId: number, party: TestPokemon[], box: TestPokemon[], saveIndex: number, badges?: number[], family?: keyof typeof FAMILIES }): ArrayBuffer {
  const family = FAMILIES[options.family ?? 'frlg']
  const file = new Uint8Array(0x20000)
  const view = new DataView(file.buffer)

  // Store sections in a rotated order, like the game does.
  const rotation = 3
  const sectionOffset = (id: number) => SLOT_B + ((id + rotation) % 14) * SECTION_SIZE

  for (let id = 0; id < 14; id++) {
    const offset = sectionOffset(id)
    view.setUint16(offset + 0xFF4, id, true)
    view.setUint32(offset + 0xFF8, 0x08012025, true)
    view.setUint32(offset + 0xFFC, options.saveIndex, true)
  }

  view.setUint32(sectionOffset(0) + 0x0A, options.trainerId, true)
  view.setUint32(sectionOffset(0) + 0xAC, family.gameCode, true)

  // Each badge is one flag bit, in save block 1 (sections 1 to 4, 3968 bytes each).
  for (const badge of options.badges ?? []) {
    const flag = family.firstBadge + badge
    const offset = family.flags + (flag >> 3)
    file[sectionOffset(1 + Math.floor(offset / 3968)) + (offset % 3968)] |= 1 << (flag & 7)
  }

  const team = sectionOffset(1)
  view.setUint32(team + family.teamSize, options.party.length, true)
  options.party.forEach((p, i) => file.set(encodePokemon(p, 100), team + family.team + i * 100))

  // PC buffer across sections 5–13 (3968 bytes each, 2000 in the last).
  const pc = new Uint8Array(3968 * 8 + 2000)
  options.box.forEach((p, i) => pc.set(encodePokemon(p, 80), 4 + i * 80))
  for (let id = 5; id <= 13; id++) {
    const start = (id - 5) * 3968
    file.set(pc.subarray(start, start + (id === 13 ? 2000 : 3968)), sectionOffset(id))
  }

  return file.buffer
}

describe('readGen3Save', () => {
  const trainerId = ((54321 << 16) | 12345) >>> 0

  it('reads the party and boxes with species, level, nickname and shininess', () => {
    // Shiny: tid ^ sid ^ pidLow ^ pidHigh < 8.
    const shinyPersonality = (((12345 ^ 54321) << 16) | 3) >>> 0

    const save = buildSave({
      trainerId,
      saveIndex: 7,
      party: [
        { personality: 0x1234_5679, trainerId, species: 6, experience: 1000, nickname: 'CHARIZARD', level: 42 },
        { personality: shinyPersonality, trainerId, species: 277, experience: 50, nickname: 'Leafy', level: 5 }
      ],
      box: [{ personality: 0x0BAD_CAFE, trainerId, species: 150, experience: 999, nickname: 'MEWTWO' }]
    })

    const result = readGen3Save(save)

    expect(result.trainerId).toBe(trainerId)
    expect(result.skipped).toBe(0)
    expect(result.pokemon).toEqual([
      expect.objectContaining({ gen3Species: 6, level: 42, nickname: 'CHARIZARD', isShiny: false, location: 'party' }),
      expect.objectContaining({ gen3Species: 277, level: 5, nickname: 'Leafy', isShiny: true, location: 'party' }),
      expect.objectContaining({ gen3Species: 150, level: null, experience: 999, location: 'box' })
    ])
  })

  it('skips eggs and Pokémon whose checksum does not match', () => {
    const save = buildSave({
      trainerId,
      saveIndex: 1,
      party: [{ personality: 1, trainerId, species: 25, experience: 0, nickname: 'EGG', isEgg: true }],
      box: [{ personality: 2, trainerId, species: 25, experience: 0, nickname: 'PIKACHU', corruptChecksum: true }]
    })

    const result = readGen3Save(save)

    expect(result.pokemon).toEqual([])
    expect(result.skipped).toBe(2)
  })

  it('reads which badges were earned', () => {
    const save = buildSave({ trainerId, saveIndex: 3, party: [], box: [], badges: [0, 1, 7] })

    expect(readGen3Save(save).badges).toEqual([true, true, false, false, false, false, false, true])
  })

  it('reads a Ruby save, whose party and badges sit elsewhere', () => {
    const save = buildSave({
      family: 'rs',
      trainerId,
      saveIndex: 2,
      party: [{ personality: 0x1234_5679, trainerId, species: 280, experience: 135, nickname: 'TREECKO', level: 6 }],
      box: [{ personality: 0x0BAD_CAFE, trainerId, species: 283, experience: 60, nickname: 'MUDKIP' }],
      badges: [0, 2]
    })

    const result = readGen3Save(save)

    expect(result.layout.family).toBe('rs')
    expect(result.pokemon).toEqual([
      expect.objectContaining({ gen3Species: 280, level: 6, location: 'party' }),
      expect.objectContaining({ gen3Species: 283, location: 'box' })
    ])
    expect(result.badges).toEqual([true, false, true, false, false, false, false, false])
  })

  it('reads an Emerald save, told apart by the key where the others write their game code', () => {
    const save = buildSave({
      family: 'e',
      trainerId,
      saveIndex: 4,
      party: [{ personality: 0x1234_5679, trainerId, species: 280, experience: 135, nickname: 'TREECKO', level: 6 }],
      box: [],
      badges: [0, 3]
    })

    const result = readGen3Save(save)

    expect(result.layout.family).toBe('e')
    expect(result.pokemon).toEqual([expect.objectContaining({ gen3Species: 280, level: 6, location: 'party' })])
    expect(result.badges).toEqual([true, false, false, true, false, false, false, false])
  })

  it("reads an Emerald game's save as Emerald even when its key happens to be 0", () => {
    const save = buildSave({ family: 'e', trainerId, saveIndex: 4, party: [], box: [], badges: [1] })
    new DataView(save).setUint32(0xE000 + 3 * 0x1000 + 0xAC, 0, true)

    expect(readGen3Save(save).layout.family).toBe('rs')
    expect(readGen3Save(save, 'e').layout.family).toBe('e')
    expect(readGen3Save(save, 'e').badges[1]).toBe(true)
  })

  it('refuses a file without a valid save', () => {
    expect(() => readGen3Save(new ArrayBuffer(0x20000))).toThrow(Gen3SaveError)
  })
})
