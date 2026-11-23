import { AlertTriangle, CheckCircle2, CircleDashed, RefreshCw } from 'lucide-react'
import type { SyncProgress } from '@/lib/gen3/firered-sync.ts'
import { cn } from '@/lib/utils.ts'

export type SyncOutcome =
  | { kind: 'synced', at: Date }
  | { kind: 'no-save', at: Date }
  | { kind: 'failed', at: Date, message: string }

export interface SyncStatusProps {
  progress: SyncProgress | null
  outcome: SyncOutcome | null
  isRunning: boolean
  // The game is running in another tab, which is the one syncing.
  isElsewhere?: boolean
  lastBackupUtc: string | null
}

type Tone = 'working' | 'good' | 'bad' | 'neutral'

const TONES: Record<Tone, string> = {
  working: 'text-sky-600 dark:text-sky-400',
  good: 'text-emerald-600 dark:text-emerald-400',
  bad: 'text-red-600 dark:text-red-400',
  neutral: 'text-muted-foreground'
}

// The one answer to "is my game on PokeHub?". It speaks of the last in-game save, because
// progress since then isn't in the save file and can't be seen from here.
export function describeSync ({ progress, outcome, isRunning, isElsewhere = false, lastBackupUtc }: SyncStatusProps): { tone: Tone, title: string, detail: string } {
  if (progress) {
    return {
      tone: 'working',
      title: 'Sincronizando',
      detail: progress.total > 0 ? `${progress.done} de ${progress.total} Pokémon` : 'Lendo o save...'
    }
  }

  if (outcome?.kind === 'synced') {
    return { tone: 'good', title: 'Sincronizado', detail: `Último save do jogo enviado às ${time(outcome.at)}.` }
  }

  if (outcome?.kind === 'failed') {
    return { tone: 'bad', title: 'A sincronização falhou', detail: `Às ${time(outcome.at)}: ${outcome.message}` }
  }

  if (outcome?.kind === 'no-save') {
    return { tone: 'neutral', title: 'Nenhum save ainda', detail: 'Salve dentro do jogo para sincronizar.' }
  }

  if (isElsewhere) {
    return { tone: 'neutral', title: 'Aberto em outra aba', detail: 'Ela é quem sincroniza este save.' }
  }

  const backup = lastBackupUtc ? ` Último backup: ${new Date(lastBackupUtc).toLocaleString()}.` : ''

  return isRunning
    ? { tone: 'neutral', title: 'Jogo aberto', detail: `Salve dentro do jogo para guardar o progresso.${backup}` }
    : { tone: 'neutral', title: 'Jogo fechado', detail: `Inicie o jogo para sincronizar.${backup}` }
}

export function SyncStatus (props: SyncStatusProps) {
  const { tone, title, detail } = describeSync(props)
  const Icon = tone === 'working' ? RefreshCw : tone === 'good' ? CheckCircle2 : tone === 'bad' ? AlertTriangle : CircleDashed

  return (
    <div role='status' className='flex min-w-0 items-start gap-1.5 text-sm'>
      <Icon className={cn('mt-0.5 size-4 shrink-0', TONES[tone], tone === 'working' && 'animate-spin')} />
      <p className='min-w-0'>
        <span className={cn('font-medium', TONES[tone])}>{title}.</span>{' '}
        <span className='text-muted-foreground'>{detail}</span>
      </p>
    </div>
  )
}

function time (date: Date) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}
