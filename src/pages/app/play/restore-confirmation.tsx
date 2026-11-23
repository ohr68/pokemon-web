import { Button } from '@/components/ui/button.tsx'
import type { SaveFileBackup } from '@/lib/gen3/firered-sync.ts'
import { formatBackupDate } from './backup-row.tsx'

export interface RestoreConfirmationProps {
  backup: SaveFileBackup
  isRestoring: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function RestoreConfirmation ({ backup, isRestoring, onConfirm, onCancel }: RestoreConfirmationProps) {
  return (
    <div className='flex flex-col gap-2 rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-sm'>
      <p>
        Restaurar o save de <strong>{formatBackupDate(backup.uploadedOnUtc)}</strong>? O save atual ganha um
        backup antes, e o jogo reinicia a partir do restaurado.
      </p>
      <div className='flex gap-2'>
        <Button size='sm' disabled={isRestoring} onClick={onConfirm}>
          {isRestoring ? 'Restaurando...' : 'Restaurar'}
        </Button>
        <Button size='sm' variant='outline' disabled={isRestoring} onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </div>
  )
}
