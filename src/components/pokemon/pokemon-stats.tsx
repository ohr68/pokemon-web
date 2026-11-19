import type { PokemonStat } from '@/@types/pokemon.ts'
import { cn } from '@/lib/utils.ts'
import { getTypeStyle } from '@/lib/pokemon-types.ts'

export interface PokemonStatsProps {
  stats: Array<PokemonStat>
  type?: string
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

export function PokemonStats ({ stats, type }: PokemonStatsProps) {
  const { badge } = getTypeStyle(type)
  const total = stats.reduce((sum, { baseStat }) => sum + baseStat, 0)

  return (
    <dl className='grid grid-cols-[auto_auto_1fr] items-center gap-x-4 gap-y-2'>
      {stats.map(({ stat, baseStat }) => (
        <div key={stat.name} className='contents'>
          <dt className='text-sm text-muted-foreground'>{statLabels[stat.name] ?? stat.name}</dt>
          <dd className='text-right text-sm font-semibold tabular-nums'>{baseStat}</dd>
          <dd className='h-2 overflow-hidden rounded-full bg-muted'>
            <div
              className={cn('h-full rounded-full', badge)}
              style={{ width: `${Math.min(baseStat / MAX_STAT, 1) * 100}%` }}
            />
          </dd>
        </div>
      ))}
      <dt className='mt-1 text-sm font-semibold'>Total</dt>
      <dd className='mt-1 text-right text-sm font-bold tabular-nums'>{total}</dd>
    </dl>
  )
}
