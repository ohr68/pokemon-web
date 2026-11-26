// Builds Pokémon as the Gen 6 and Gen 7 games store them, for the save readers' tests.
import { blockOrder, BOX_PK7_SIZE, PARTY_PK7_SIZE, xorStream } from './pk7.ts'

export interface TestPokemon {
  encryptionConstant: number
  personality: number
  trainerId: number
  species: number
  experience?: number
  level?: number
  nickname?: string
  originGame?: number
  // Friendship towards its original trainer, and towards a later one once traded.
  friendship?: number
  tradedFriendship?: number
  isEgg?: boolean
}

export function utf16 (text: string, size: number) {
  const bytes = new Uint8Array(size)
  const view = new DataView(bytes.buffer)
  ;[...text].forEach((char, i) => view.setUint16(i * 2, char.charCodeAt(0), true))
  return bytes
}

// A Pokémon as the games store it: checksummed, shuffled, then encrypted.
export function encodePk7 (p: TestPokemon, party: boolean): Uint8Array {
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
  view.setUint8(0xCA, p.friendship ?? 70)
  if (p.tradedFriendship !== undefined) {
    view.setUint8(0x93, 1)
    view.setUint8(0xA2, p.tradedFriendship)
  }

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
