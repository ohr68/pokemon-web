import { Button } from '@/components/ui/button.tsx'
import type { PreparedSave } from '@/lib/gen3/save-import.ts'

export interface PendingImport extends PreparedSave {
  fileName: string
}

export interface ImportPreviewProps {
  pending: PendingImport
  isWorking: boolean
  onImport: (loadIntoGame: boolean) => void
  onCancel: () => void
}

// What's in the chosen file, before it goes anywhere.
export function ImportPreview ({ pending, isWorking, onImport, onCancel }: ImportPreviewProps) {
  return (
    <div className='flex flex-col gap-2 rounded-lg border border-sky-500/40 bg-sky-500/5 p-3 text-sm'>
      <p>
        <strong>{pending.fileName}</strong>: treinador <strong>{pending.summary.playerName || '?'}</strong> (ID{' '}
        {String(pending.summary.trainerId).padStart(5, '0')}), {pending.summary.badges} insígnias,{' '}
        {pending.summary.pokemon} Pokémon.
      </p>
      {pending.notes.map((note) => <p key={note} className='text-xs text-muted-foreground'>{note}</p>)}
      <div className='flex flex-wrap gap-2'>
        <Button size='sm' disabled={isWorking} onClick={() => onImport(true)}>Guardar e carregar no jogo</Button>
        <Button size='sm' variant='outline' disabled={isWorking} onClick={() => onImport(false)}>Só guardar no PokeHub</Button>
        <Button size='sm' variant='ghost' disabled={isWorking} onClick={onCancel}>Cancelar</Button>
      </div>
    </div>
  )
}
