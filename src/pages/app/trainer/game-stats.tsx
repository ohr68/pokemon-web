import { useQuery } from '@tanstack/react-query'
import { fetchMyGameStats } from '@/api/pokehub/progression.ts'
import { GameStatsCard } from './game-stats-card.tsx'

// Each game's own numbers, as of its last sync.
export function GameStatsSection () {
  const { data } = useQuery({ queryKey: ['pokehub', 'me', 'game-stats'], queryFn: fetchMyGameStats })

  if (!data) return null

  return (
    <section className='flex flex-col gap-4'>
      <h2 className='text-xl font-semibold'>Nos jogos</h2>

      {data.length === 0 && (
        <p className='rounded-xl border p-5 text-sm text-muted-foreground'>
          Sincronize um jogo para trazer suas estatísticas para cá.
        </p>
      )}

      {data.map((game) => <GameStatsCard key={game.gameId} game={game} />)}
    </section>
  )
}
