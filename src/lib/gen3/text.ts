// The Generation III character set (English games): letters, digits and common punctuation.
// Strings end with 0xFF; anything outside the set reads as "?".

const PUNCTUATION: Record<number, string> = {
  0x00: ' ',
  0xAB: '!',
  0xAC: '?',
  0xAD: '.',
  0xAE: '-',
  0xB0: '…',
  0xB1: '“',
  0xB2: '”',
  0xB3: '‘',
  0xB4: '’',
  0xB5: '♂',
  0xB6: '♀',
  0xB8: ',',
  0xBA: '/'
}

const PUNCTUATION_BYTES = new Map(Object.entries(PUNCTUATION).map(([byte, char]) => [char, Number(byte)]))
// Typed equivalents of the game's curly quotes.
PUNCTUATION_BYTES.set("'", 0xB4)
PUNCTUATION_BYTES.set('"', 0xB2)

const END = 0xFF
const QUESTION_MARK = 0xAC

export function decodeText (bytes: Uint8Array): string {
  let text = ''

  for (const byte of bytes) {
    if (byte === END) break
    text += decodeChar(byte)
  }

  return text.trim()
}

/**
 * Encodes text into a fixed-size field, ended (and padded) with 0xFF. Text longer than the
 * field is cut; characters the game can't show become "?".
 */
export function encodeText (text: string, length: number): Uint8Array {
  const bytes = new Uint8Array(length).fill(END)

  ;[...text].slice(0, length).forEach((char, i) => {
    bytes[i] = encodeChar(char)
  })

  return bytes
}

function decodeChar (byte: number): string {
  if (byte >= 0xBB && byte <= 0xD4) return String.fromCharCode(65 + byte - 0xBB) // A–Z
  if (byte >= 0xD5 && byte <= 0xEE) return String.fromCharCode(97 + byte - 0xD5) // a–z
  if (byte >= 0xA1 && byte <= 0xAA) return String.fromCharCode(48 + byte - 0xA1) // 0–9

  return PUNCTUATION[byte] ?? '?'
}

function encodeChar (char: string): number {
  const code = char.charCodeAt(0)

  if (char >= 'A' && char <= 'Z') return 0xBB + code - 65
  if (char >= 'a' && char <= 'z') return 0xD5 + code - 97
  if (char >= '0' && char <= '9') return 0xA1 + code - 48

  return PUNCTUATION_BYTES.get(char) ?? QUESTION_MARK
}
