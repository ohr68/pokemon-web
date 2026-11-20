// Keeps game ROMs in this browser's IndexedDB: a game's ROM is downloaded from PokeHub once,
// then reused until the admin uploads a new one (its SHA-256 changes). Clearing site data (or
// "Limpar cache da ROM") removes them.

const DB_NAME = 'pokemon-web-roms'
const STORE = 'roms'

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

interface CachedRom {
  sha256: string
  bytes: ArrayBuffer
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

const keyFor = (slug: string) => `game:${slug}`

/** The game's cached ROM, if it is still the version PokeHub has. */
export async function loadCachedRom (slug: string, sha256: string): Promise<ArrayBuffer | null> {
  const cached = await run<CachedRom | undefined>('readonly', (store) => store.get(keyFor(slug)))

  return cached?.sha256 === sha256 ? cached.bytes : null
}

export async function cacheRom (slug: string, sha256: string, bytes: ArrayBuffer): Promise<void> {
  await run('readwrite', (store) => store.put({ sha256, bytes } satisfies CachedRom, keyFor(slug)))
}

export async function forgetCachedRom (slug: string): Promise<void> {
  await run('readwrite', (store) => store.delete(keyFor(slug)))
}
