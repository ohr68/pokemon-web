import { useState, type RefObject } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { History } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'
import { backUpSave, downloadBackup, listBackups, type SaveFileBackup } from '@/lib/gen3/firered-sync.ts'
import { readGen3Save } from '@/lib/gen3/save-reader.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'

export const saveBackupsQueryKey = ['firered', 'save-files']

export interface SaveBackupsProps {
  emulator: RefObject<GbaEmulatorHandle | null>
}

// The FireRed save files backed up on PokeHub, and putting one back into the game.
export function SaveBackups ({ emulator }: SaveBackupsProps) {
  const queryClient = useQueryClient()
  const backups = useQuery({ queryKey: saveBackupsQueryKey, queryFn: listBackups })
  const [confirming, setConfirming] = useState<SaveFileBackup | null>(null)
  const [isRestoring, setIsRestoring] = useState(false)

  async function handleRestore (backup: SaveFileBackup) {
    if (!emulator.current) return

    // Started right away, inside the click, so the browser allows the game's sound.
    const started = emulator.current.start()
    setIsRestoring(true)

    try {
      await started

      // The save in the browser is backed up first, so restoring never loses progress.
      // Skipped when there is no save yet (a new game).
      const current = await emulator.current.getSave().catch((error: Error) => {
        if (error.message.includes('no save')) return null
        throw error
      })

      if (current && isFireRedSave(current)) {
        await backUpSave(current)
      }

      await emulator.current.restoreSave(await downloadBackup(backup.id))

      toast.success(`Save de ${formatDate(backup.uploadedOnUtc)} restaurado. O jogo reiniciou a partir dele.`)
      setConfirming(null)
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? (error instanceof Error ? error.message : 'Não foi possível restaurar o save.'))
    } finally {
      setIsRestoring(false)
      await queryClient.invalidateQueries({ queryKey: saveBackupsQueryKey })
    }
  }

  return (
    // Refreshed on open: a backup may have been added since (another tab, another device).
    <details
      className='group rounded-lg border p-3'
      onToggle={(event) => { if (event.currentTarget.open) backups.refetch().catch(() => undefined) }}
    >
      <summary className='flex cursor-pointer items-center gap-2 text-sm font-medium'>
        <History className='size-4' />
        Backups do save no PokeHub
        {backups.data && <span className='text-muted-foreground'>({backups.data.length})</span>}
      </summary>

      <div className='mt-3 flex flex-col gap-2'>
        {backups.isPending && <p className='text-sm text-muted-foreground'>Carregando...</p>}
        {backups.isError && <p className='text-sm text-red-500'>Não foi possível carregar os backups.</p>}
        {backups.data?.length === 0 && (
          <p className='text-sm text-muted-foreground'>Nenhum backup ainda. Sincronizar faz um backup do save.</p>
        )}

        {confirming && (
          <div className='flex flex-col gap-2 rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-sm'>
            <p>
              Restaurar o save de <strong>{formatDate(confirming.uploadedOnUtc)}</strong>? O save atual ganha um
              backup antes, e o jogo reinicia a partir do restaurado.
            </p>
            <div className='flex gap-2'>
              <Button size='sm' disabled={isRestoring} onClick={() => handleRestore(confirming)}>
                {isRestoring ? 'Restaurando...' : 'Restaurar'}
              </Button>
              <Button size='sm' variant='outline' disabled={isRestoring} onClick={() => setConfirming(null)}>
                Cancelar
              </Button>
            </div>
          </div>
        )}

        <ul className='flex flex-col divide-y'>
          {backups.data?.map((backup, index) => (
            <li key={backup.id} className='flex items-center justify-between gap-3 py-2 text-sm'>
              <span>
                {formatDate(backup.uploadedOnUtc)}
                {index === 0 && <span className='ml-2 text-xs text-muted-foreground'>mais recente</span>}
                <span className='ml-2 text-xs text-muted-foreground'>{Math.round(backup.sizeBytes / 1024)} KB</span>
              </span>
              <Button size='sm' variant='outline' disabled={isRestoring} onClick={() => setConfirming(backup)}>
                Restaurar
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </details>
  )
}

function isFireRedSave (bytes: ArrayBuffer) {
  try {
    readGen3Save(bytes)
    return true
  } catch {
    return false
  }
}

function formatDate (utc: string) {
  return new Date(utc).toLocaleString()
}
