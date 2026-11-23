import { cn } from '@/lib/utils.ts'
import { type Level } from './system-status.ts'
import { LevelIcon } from './level-icon.tsx'

export function StatusSummary ({ level, text }: { level: Level, text: string }) {
  return (
    <div className={cn('flex items-center gap-3 rounded-2xl border p-4 text-sm font-medium', {
      'border-emerald-500/40 bg-emerald-500/10': level === 'ok',
      'border-amber-500/40 bg-amber-500/10': level === 'warning',
      'border-red-500/40 bg-red-500/10': level === 'error'
    })}
    >
      <LevelIcon level={level} className='size-5' />
      {text}
    </div>
  )
}
