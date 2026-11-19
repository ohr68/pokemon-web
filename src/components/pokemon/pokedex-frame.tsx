import type { PropsWithChildren } from 'react'
import { cn } from '@/lib/utils.ts'

export interface PokedexFrameProps extends PropsWithChildren {
  className?: string
}

// A red, device-like shell with the classic indicator lights, wrapping the "screen".
export function PokedexFrame ({ children, className }: PokedexFrameProps) {
  return (
    <div
      className={cn(
        'flex w-full flex-col gap-3 rounded-2xl bg-linear-to-b from-red-500 to-red-700 p-3 shadow-lg ring-1 ring-black/30 sm:p-4',
        className
      )}
    >
      <div aria-hidden className='flex items-center gap-3 px-1'>
        <span className='size-9 rounded-full bg-radial-[at_35%_35%] from-sky-200 via-sky-500 to-blue-800 ring-4 ring-white/90 shadow-md sm:size-11' />
        <span className='size-3 rounded-full bg-red-300 ring-1 ring-black/30' />
        <span className='size-3 rounded-full bg-yellow-300 ring-1 ring-black/30' />
        <span className='size-3 rounded-full bg-green-400 ring-1 ring-black/30' />
      </div>

      <div className='rounded-xl bg-zinc-200 p-2 shadow-inner ring-1 ring-black/30 sm:p-3'>
        {children}
      </div>

      <div aria-hidden className='flex items-center justify-between px-1'>
        <span className='size-6 rounded-full bg-red-900/70 ring-1 ring-black/30' />
        <span className='flex flex-col gap-1'>
          <span className='h-1 w-10 rounded-full bg-red-900/60' />
          <span className='h-1 w-10 rounded-full bg-red-900/60' />
          <span className='h-1 w-10 rounded-full bg-red-900/60' />
        </span>
      </div>
    </div>
  )
}
