// Keeps the player's own GBA ROM in this browser's IndexedDB, so it's picked once and never
// uploaded anywhere. Clearing site data (or "Forget ROM") removes it.

const DB_NAME = 'pokemon-web-roms'
const STORE = 'roms'
const KEY = 'gba'

export interface StoredRom {
  fileName: string
  bytes: ArrayBuffer
  // From the cartridge header.
  title: string
  gameCode: string
}

export interface RomInfo {
  title: string
  gameCode: string
  // FireRed's game code is BPR plus a region letter (BPRE for the US release).
  isFireRed: boolean
}

// The header holds the internal title at 0xA0 (12 bytes) and the game code at 0xAC (4 bytes),
// right after the fixed Nintendo logo; a file shorter than the header is not a GBA ROM.
const HEADER_SIZE = 0xC0

export function readRomInfo (bytes: ArrayBuffer): RomInfo | null {
  if (bytes.byteLength < HEADER_SIZE) return null

  const ascii = (start: number, length: number) =>
    String.fromCharCode(...new Uint8Array(bytes, start, length)).replace(/\0+$/, '').trim()

  const title = ascii(0xA0, 12)
  const gameCode = ascii(0xAC, 4)

  if (!/^[A-Z0-9]{4}$/.test(gameCode)) return null

  return { title, gameCode, isFireRed: gameCode.startsWith('BPR') }
}

function openDb (): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function run<T> (mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb()

  try {
    return await new Promise<T>((resolve, reject) => {
      const request = action(db.transaction(STORE, mode).objectStore(STORE))
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  } finally {
    db.close()
  }
}

export async function saveRom (file: File): Promise<StoredRom> {
  const bytes = await file.arrayBuffer()
  const info = readRomInfo(bytes)

  if (!info) {
    throw new Error("This file doesn't look like a GBA ROM.")
  }

  const rom: StoredRom = { fileName: file.name, bytes, title: info.title, gameCode: info.gameCode }

  await run('readwrite', (store) => store.put(rom, KEY))

  return rom
}

export async function loadRom (): Promise<StoredRom | null> {
  const rom = await run<StoredRom | undefined>('readonly', (store) => store.get(KEY))

  return rom ?? null
}

export async function forgetRom (): Promise<void> {
  await run('readwrite', (store) => store.delete(KEY))
}
