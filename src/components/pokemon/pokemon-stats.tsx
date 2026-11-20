import type { PokemonStat } from '@/@types/pokemon.ts'
import { cn } from '@/lib/utils.ts'

export interface PokemonStatsProps {
  stats: Array<PokemonStat>
}

const statLabels: Record<string, string> = {
  hp: 'HP',
  attack: 'Attack',
  defense: 'Defense',
  'special-attack': 'Sp. Atk',
  'special-defense': 'Sp. Def',
  speed: 'Speed'
}

// The highest base stat in the games (Blissey's HP), so bars are comparable across Pokémon.
const MAX_STAT = 255
// The highest base stat total of a regular (non-Mega) Pokémon, Arceus.
const MAX_TOTAL = 720

// Low stats read red and high ones green, so strengths stand out at a glance.
function tierColor (value: number) {
  if (value < 50) return { bar: 'bg-red-500', text: 'text-red-500' }
  if (value < 80) return { bar: 'bg-orange-500', text: 'text-orange-500' }
  if (value < 100) return { bar: 'bg-yellow-500', text: 'text-yellow-600 dark:text-yellow-400' }
  if (value < 130) return { bar: 'bg-lime-500', text: 'text-lime-600 dark:text-lime-400' }
  return { bar: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400' }
}

export function PokemonStats ({ stats }: PokemonStatsProps) {
  const total = stats.reduce((sum, { baseStat }) => sum + baseStat, 0)
  const share = Math.min(total / MAX_TOTAL, 1)
  // Ring drawn with an SVG circle: its dash covers the share of the circumference.
  const circumference = 2 * Math.PI * 40

  return (
    <div className='flex flex-col items-center gap-6 sm:flex-row sm:items-center'>
      <div className='relative size-32 shrink-0'>
        <svg viewBox='0 0 100 100' className='size-full -rotate-90'>
          <circle cx='50' cy='50' r='40' className='fill-none stroke-muted' strokeWidth='10' />
          <circle
            cx='50'
            cy='50'
            r='40'
            className='fill-none stroke-primary transition-[stroke-dashoffset] duration-700'
            strokeWidth='10'
            strokeLinecap='round'
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - share)}
          />
        </svg>
        <div className='absolute inset-0 flex flex-col items-center justify-center'>
          <span className='text-2xl font-bold tabular-nums'>{total}</span>
          <span className='text-xs text-muted-foreground'>Total</span>
        </div>
      </div>

      <dl className='grid w-full grid-cols-[auto_auto_1fr] items-center gap-x-4 gap-y-2'>
        {stats.map(({ stat, baseStat }) => {
          const color = tierColor(baseStat)

          return (
            <div key={stat.name} className='contents'>
              <dt className='text-sm text-muted-foreground'>{statLabels[stat.name] ?? stat.name}</dt>
              <dd className={cn('text-right text-sm font-semibold tabular-nums', color.text)}>{baseStat}</dd>
              <dd className='h-2 overflow-hidden rounded-full bg-muted'>
                <div
                  className={cn('h-full rounded-full transition-[width] duration-700', color.bar)}
                  style={{ width: `${Math.min(baseStat / MAX_STAT, 1) * 100}%` }}
                />
              </dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}
