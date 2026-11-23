import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils.ts'
import { type Level } from './system-status.ts'

export function LevelIcon ({ level, className }: { level: Level, className?: string }) {
  if (level === 'ok') return <CheckCircle2 className={cn('text-emerald-500', className)} />
  if (level === 'warning') return <AlertTriangle className={cn('text-amber-500', className)} />
  return <XCircle className={cn('text-red-500', className)} />
}
