import { cn } from '@/lib/utils.ts'

export function RestartWarning ({ isRisky, text }: { isRisky: boolean, text: string }) {
  return <p className={cn('text-xs', isRisky ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground')}>{text}</p>
}
