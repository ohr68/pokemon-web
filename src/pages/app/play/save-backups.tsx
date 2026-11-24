import { useState, type RefObject } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { backUpSave, downloadBackup, listBackups, type SaveFileBackup } from '@/lib/gen3/save-sync.ts'
import { readGen3Save } from '@/lib/gen3/save-reader.ts'
import { downloadFile } from '@/lib/gen3/save-import.ts'
import { waitForSave } from '@/lib/gen3/save-lock.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { BackupRow, formatBackupDate } from './backup-row.tsx'
import { useGameConnection } from './game-connection-context.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'
import { RestoreConfirmation } from './restore-confirmation.tsx'
import { saveBackupsQueryKey } from './save-query-keys.ts'

export interface SaveBackupsProps {
  emulator: RefObject<GbaEmulatorHandle | null>
}

// The game's save files backed up on PokeHub, and putting one back into the game. Each game
// lists only its own, so a backup can't be restored into the wrong game.
export function SaveBackups ({ emulator }: SaveBackupsProps) {
  const queryClient = useQueryClient()
  const game = useGameConnection()
  const backups = useQuery({ queryKey: saveBackupsQueryKey(game), queryFn: () => listBackups(game) })
  const [confirming, setConfirming] = useState<SaveFileBackup | null>(null)
  const [isRestoring, setIsRestoring] = useState(false)

  async function handleRestore (backup: SaveFileBackup) {
    if (!emulator.current) return

    // Started right away, inside the click, so the browser allows the game's sound.
    const started = emulator.current.start()
    setIsRestoring(true)
    const release = await waitForSave()

    try {
      await started

      // The save in the browser is backed up first, so restoring never loses progress.
      // Skipped when there is no save yet (a new game).
      const current = await emulator.current.getSave().catch((error: Error) => {
        if (error.message.includes('no save')) return null
        throw error
      })

      if (current && isGen3Save(current)) {
        await backUpSave(game, current)
      }

      await emulator.current.restoreSave(await downloadBackup(game, backup.id))

      toast.success(`Save de ${formatBackupDate(backup.uploadedOnUtc)} restaurado. O jogo reiniciou a partir dele.`)
      setConfirming(null)
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? (error instanceof Error ? error.message : 'Não foi possível restaurar o save.'))
    } finally {
      release()
      setIsRestoring(false)
      await queryClient.invalidateQueries({ queryKey: saveBackupsQueryKey(game) })
    }
  }

  // The backup as a .sav file, to load in another emulator, a flash cart or a cartridge.
  async function handleDownload (backup: SaveFileBackup) {
    try {
      downloadFile(await downloadBackup(game, backup.id), `${game.name} ${fileDate(backup.uploadedOnUtc)}.sav`)
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? 'Não foi possível baixar o backup.')
    }
  }

  return (
    <div className='flex flex-col gap-2'>
      {backups.isPending && <p className='text-sm text-muted-foreground'>Carregando...</p>}
      {backups.isError && <p className='text-sm text-red-500'>Não foi possível carregar os backups.</p>}
      {backups.data?.length === 0 && (
        <p className='text-sm text-muted-foreground'>Nenhum backup ainda. Sincronizar faz um backup do save.</p>
      )}

      {confirming && (
        <RestoreConfirmation
          backup={confirming}
          isRestoring={isRestoring}
          onConfirm={() => handleRestore(confirming)}
          onCancel={() => setConfirming(null)}
        />
      )}

      <ul className='flex flex-col divide-y'>
        {backups.data?.map((backup, index) => (
          <BackupRow
            key={backup.id}
            backup={backup}
            isLatest={index === 0}
            isRestoring={isRestoring}
            onDownload={() => handleDownload(backup)}
            onRestore={() => setConfirming(backup)}
          />
        ))}
      </ul>
    </div>
  )
}

function isGen3Save (bytes: ArrayBuffer) {
  try {
    readGen3Save(bytes)
    return true
  } catch {
    return false
  }
}

// 2026-11-21 14h05, safe in a file name.
function fileDate (utc: string) {
  const d = new Date(utc)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}h${pad(d.getMinutes())}`
}
