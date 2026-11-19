import { cn } from '@/lib/utils.ts'

export interface CaughtMarkProps {
  className?: string
}

// A small Pokéball shown next to species the signed-in trainer has caught.
export function CaughtMark ({ className }: CaughtMarkProps) {
  return (
    <svg
      viewBox='0 0 16 16'
      role='img'
      aria-label='Caught'
      className={cn('size-4 shrink-0', className)}
    >
      <title>Caught</title>
      <path d='M1 8a7 7 0 0 1 14 0Z' className='fill-red-500' />
      <path d='M1 8a7 7 0 0 0 14 0Z' className='fill-white' />
      <circle cx='8' cy='8' r='7' className='fill-none stroke-zinc-900' strokeWidth='1.5' />
      <path d='M1 8h14' className='stroke-zinc-900' strokeWidth='1.5' />
      <circle cx='8' cy='8' r='2.25' className='fill-white stroke-zinc-900' strokeWidth='1.5' />
    </svg>
  )
}
