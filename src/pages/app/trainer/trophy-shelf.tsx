import { useQuery } from '@tanstack/react-query'
import { Lock, Trophy as TrophyIcon } from 'lucide-react'
import { fetchMyTrophies, type Trophy, type TrophyTier } from '@/api/pokehub/progression.ts'
import { cn } from '@/lib/utils.ts'

const TIER: Record<TrophyTier, { label: string, icon: string, ring: string }> = {
  bronze: { label: 'Bronze', icon: 'text-amber-600', ring: 'bg-amber-600/15 ring-amber-600/40' },
  silver: { label: 'Prata', icon: 'text-slate-300', ring: 'bg-slate-300/15 ring-slate-300/40' },
  gold: { label: 'Ouro', icon: 'text-yellow-400', ring: 'bg-yellow-400/15 ring-yellow-400/40' }
}

// Earned trophies first (newest first), then the ones still to earn, closest first.
function order (trophies: Trophy[]) {
  const earned = trophies.filter((t) => t.earnedOnUtc).sort((a, b) => b.earnedOnUtc!.localeCompare(a.earnedOnUtc!))
  const locked = trophies.filter((t) => !t.earnedOnUtc).sort((a, b) => b.progress / b.target - a.progress / a.target)
  return [...earned, ...locked]
}

export function TrophyShelf () {
  const { data } = useQuery({ queryKey: ['pokehub', 'me', 'trophies'], queryFn: fetchMyTrophies, refetchInterval: 30_000 })

  if (!data) return null

  const earnedCount = data.filter((t) => t.earnedOnUtc).length

  return (
    <section className='flex flex-col gap-4'>
      <div className='flex items-baseline justify-between'>
        <h2 className='text-xl font-semibold'>Troféus</h2>
        <span className='text-sm text-muted-foreground'>{earnedCount} de {data.length}</span>
      </div>

      <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
        {order(data).map((trophy) => <TrophyCard key={trophy.code} trophy={trophy} />)}
      </div>
    </section>
  )
}

function TrophyCard ({ trophy }: { trophy: Trophy }) {
  const tier = TIER[trophy.tier]
  const isEarned = trophy.earnedOnUtc !== null

  return (
    <div className={cn('flex items-center gap-3 rounded-xl border p-3', !isEarned && 'opacity-70')}>
      <span className={cn('flex size-12 shrink-0 items-center justify-center rounded-full ring-1', isEarned ? tier.ring : 'bg-muted ring-border')}>
        {isEarned
          ? <TrophyIcon className={cn('size-6', tier.icon)} />
          : <Lock className='size-5 text-muted-foreground' />}
      </span>
      <div className='flex min-w-0 flex-1 flex-col gap-1'>
        <div className='flex items-baseline justify-between gap-2'>
          <span className='truncate font-semibold'>{trophy.name}</span>
          <span className={cn('shrink-0 text-[0.65rem] font-semibold uppercase tracking-wider', isEarned ? tier.icon : 'text-muted-foreground')}>
            {tier.label}
          </span>
        </div>
        <span className='truncate text-xs text-muted-foreground'>{trophy.description}</span>
        {isEarned
          ? <span className='text-xs text-muted-foreground'>Conquistado em {new Date(trophy.earnedOnUtc!).toLocaleDateString()}</span>
          : (
            <div className='flex items-center gap-2'>
              <div className='h-1.5 flex-1 overflow-hidden rounded-full bg-muted'>
                <div className='h-full rounded-full bg-primary' style={{ width: `${(trophy.progress / trophy.target) * 100}%` }} />
              </div>
              <span className='text-xs tabular-nums text-muted-foreground'>{trophy.progress}/{trophy.target}</span>
            </div>
            )}
      </div>
    </div>
  )
}
