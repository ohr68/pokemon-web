import { useQuery } from '@tanstack/react-query'
import { fetchMyBadges } from '@/api/pokehub/progression.ts'
import { GameBadgeRow } from './game-badge-row.tsx'

// One row of slots per game: earned badges in color, the rest still to win.
export function BadgeCase () {
  const { data } = useQuery({ queryKey: ['pokehub', 'me', 'badges'], queryFn: fetchMyBadges, refetchInterval: 30_000 })

  if (!data) return null

  return (
    <section className='flex flex-col gap-4'>
      <h2 className='text-xl font-semibold'>Insígnias</h2>

      {data.length === 0 && (
        <p className='rounded-xl border p-5 text-sm text-muted-foreground'>
          Sincronize um jogo para trazer suas insígnias de ginásio para cá.
        </p>
      )}

      {data.map((game) => <GameBadgeRow key={game.gameId} game={game} />)}
    </section>
  )
}
