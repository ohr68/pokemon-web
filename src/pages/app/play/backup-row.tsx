import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button.tsx'
import type { SaveFileBackup } from '@/lib/gen3/firered-sync.ts'

export interface BackupRowProps {
  backup: SaveFileBackup
  isLatest: boolean
  isRestoring: boolean
  onDownload: () => void
  onRestore: () => void
}

export function BackupRow ({ backup, isLatest, isRestoring, onDownload, onRestore }: BackupRowProps) {
  return (
    <li className='flex items-center justify-between gap-3 py-2 text-sm'>
      <span className='min-w-0'>
        {formatBackupDate(backup.uploadedOnUtc)}
        {isLatest && <span className='ml-2 text-xs text-muted-foreground'>mais recente</span>}
        <span className='ml-2 text-xs text-muted-foreground'>{Math.round(backup.sizeBytes / 1024)} KB</span>
        {backup.label && <span className='ml-2 truncate text-xs text-sky-600 dark:text-sky-400'>{backup.label}</span>}
      </span>
      <span className='flex shrink-0 gap-1'>
        <Button size='sm' variant='ghost' aria-label='Baixar este backup' onClick={onDownload}>
          <Download className='size-4' />
        </Button>
        <Button size='sm' variant='outline' disabled={isRestoring} onClick={onRestore}>
          Restaurar
        </Button>
      </span>
    </li>
  )
}

export function formatBackupDate (utc: string) {
  return new Date(utc).toLocaleString()
}
