import { useQuery } from '@tanstack/react-query'
import { fetchMyTrophies, type Trophy } from '@/api/pokehub/progression.ts'
import { TrophyCard } from './trophy-card.tsx'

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

      <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'>
        {order(data).map((trophy) => <TrophyCard key={trophy.code} trophy={trophy} />)}
      </div>
    </section>
  )
}
