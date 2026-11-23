import type { PropsWithChildren } from 'react'
import { type Level } from './system-status.ts'
import { LevelIcon } from './level-icon.tsx'

export function StatusRow ({ label, level, children }: PropsWithChildren<{ label: string, level: Level }>) {
  return (
    <div className='flex items-center justify-between gap-3 px-5 py-2.5 text-sm'>
      <span className='flex min-w-0 items-center gap-2'>
        <LevelIcon level={level} className='size-4 shrink-0' />
        <span className='truncate'>{label}</span>
      </span>
      <span className='shrink-0 text-muted-foreground'>{children}</span>
    </div>
  )
}
