import type { PokedexProgress as Progress } from '@/@types/pokehub.ts'

export interface PokedexProgressProps {
  progress: Progress
}

export function PokedexProgress ({ progress }: PokedexProgressProps) {
  const percent = progress.total === 0 ? 0 : (progress.caught / progress.total) * 100

  return (
    <div className='flex flex-col gap-2 rounded-xl border p-4'>
      <div className='flex items-baseline justify-between'>
        <span className='font-semibold'>Pokédex</span>
        <span className='text-sm text-muted-foreground tabular-nums'>
          <span className='text-base font-bold text-foreground'>{progress.caught}</span> / {progress.total} caught
        </span>
      </div>
      <div
        className='h-2.5 overflow-hidden rounded-full bg-muted'
        role='progressbar'
        aria-valuemin={0}
        aria-valuemax={progress.total}
        aria-valuenow={progress.caught}
      >
        <div className='h-full rounded-full bg-red-500 transition-all' style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}
