import { ArrowLeftRight, Award, BookOpen, Sparkles, Star, TrendingUp, Trophy } from 'lucide-react'
import type { TrainerStats } from '@/api/pokehub/progression.ts'

const STATS: Array<{ key: keyof TrainerStats, label: string, icon: typeof Star }> = [
  { key: 'catches', label: 'Capturas', icon: Star },
  { key: 'speciesDiscovered', label: 'Espécies', icon: BookOpen },
  { key: 'shinyCatches', label: 'Shinies', icon: Sparkles },
  { key: 'trades', label: 'Trocas', icon: ArrowLeftRight },
  { key: 'evolutions', label: 'Evoluções', icon: TrendingUp },
  { key: 'badges', label: 'Insígnias', icon: Award },
  { key: 'trophies', label: 'Troféus', icon: Trophy }
]

// Tiles are narrow on phones, so large counts read as 12.3K.
function formatStat (value: number) {
  return value >= 10_000 ? value.toLocaleString(undefined, { notation: 'compact', maximumFractionDigits: 1 }) : String(value)
}

export function TrainerStatsGrid ({ stats }: { stats: TrainerStats }) {
  return (
    <dl className='grid grid-cols-4 gap-3 sm:grid-cols-7'>
      {STATS.map(({ key, label, icon: Icon }) => (
        <div key={key} className='flex min-w-0 flex-col items-center gap-1 rounded-xl border px-1 py-3 text-center'>
          <Icon className='size-5 text-muted-foreground' />
          <dd className='text-2xl font-bold tabular-nums'>{formatStat(stats[key])}</dd>
          <dt className='text-xs text-muted-foreground'>{label}</dt>
        </div>
      ))}
    </dl>
  )
}
