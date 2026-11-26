import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { PageLoading } from '@/components/page-loading.tsx'
import { Button } from '@/components/ui/button.tsx'
import { fetchGame } from '@/api/pokehub/games.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { portSaveFileOf } from '@/lib/gen3/save-games.ts'
import { isConsoleGame } from '@/lib/gen7/save-games.ts'
import { GamePage } from './game-page.tsx'
import { Gen7GamePage } from './gen7-game-page.tsx'

// A game's page: its ROM comes from PokeHub (cached in this browser until the admin
// uploads a new one) and runs in the emulator. A Gen 7 game takes its save instead.
export function Play () {
  const { slug = '' } = useParams<{ slug: string }>()
  const game = useQuery({ queryKey: ['pokehub', 'games', slug], queryFn: () => fetchGame(slug) })

  if (game.isLoading) {
    return <PageLoading />
  }

  if (!game.data) {
    return (
      <div className='mx-auto flex max-w-md flex-col items-center gap-4 rounded-2xl border p-8 text-center'>
        <p>{getProblem(game.error)?.detail ?? 'Este jogo não está disponível.'}</p>
        <Button asChild variant='outline'><Link to='/play'>Voltar aos jogos</Link></Button>
      </div>
    )
  }

  // Played on a console or in Azahar (a 3DS game, or a GBA game's 3DS port): the page takes
  // its save instead of running it.
  if (isConsoleGame(game.data.slug) || portSaveFileOf(game.data.slug)) return <Gen7GamePage game={game.data} />

  // Keyed by the ROM's version, so a new ROM starts a fresh emulator.
  return <GamePage key={game.data.rom?.sha256 ?? 'no-rom'} game={game.data} />
}
