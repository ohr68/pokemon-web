import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { downloadRom, type GameDetails } from '@/api/pokehub/games.ts'
import { cacheRom, loadCachedRom, readRomInfo, type RomInfo } from '@/lib/rom-storage.ts'
import { getProblem } from '@/lib/pokehub-api.ts'

export interface LoadedRom {
  bytes: ArrayBuffer
  info: RomInfo
}

export function useGameRom (game: GameDetails) {
  const [rom, setRom] = useState<LoadedRom | null>(null)
  const [download, setDownload] = useState<number | null>(null)

  // The cached copy when it is still the current ROM; otherwise download and cache it.
  useEffect(() => {
    if (!game.rom) return
    const { sha256 } = game.rom
    let cancelled = false

    async function load () {
      let bytes = await loadCachedRom(game.slug, sha256).catch(() => null)

      if (!bytes) {
        setDownload(0)
        bytes = await downloadRom(game.slug, (share) => { if (!cancelled) setDownload(share) })
        await cacheRom(game.slug, sha256, bytes).catch(() => undefined)
      }

      const info = readRomInfo(bytes)
      if (!info) throw new Error('A ROM deste jogo não é uma ROM de GBA válida.')

      if (!cancelled) setRom({ bytes, info })
    }

    load()
      .catch((error) => toast.error(getProblem(error)?.detail ?? (error instanceof Error ? error.message : 'Não foi possível carregar a ROM.')))
      .finally(() => { if (!cancelled) setDownload(null) })

    return () => { cancelled = true }
  }, [game.slug, game.rom])

  return { rom, download }
}
