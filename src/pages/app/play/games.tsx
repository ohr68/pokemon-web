import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Gamepad2 } from 'lucide-react'
import { toast } from 'sonner'
import { Seo } from '@/components/seo.tsx'
import { PageLoading } from '@/components/page-loading.tsx'
import { fetchGames, type Game } from '@/api/pokehub/games.ts'
import { findSignInGame, isAutoSignIn, isGameSignInCallback, needsThePlayer } from '@/lib/game-connection.ts'
import { GameCard } from './game-card.tsx'

// The games trainers can play, as the admin set them up.
export function Games () {
  const navigate = useNavigate()
  const games = useQuery({ queryKey: ['pokehub', 'games'], queryFn: fetchGames })

  // Back from connecting a game to PokeHub (every game's sign-in returns to /play): finish it
  // with the game that started it, then go back to that game.
  useEffect(() => {
    if (!isGameSignInCallback() || !games.data) return

    let cancelled = false

    async function finish (list: Game[]) {
      const game = await findSignInGame(list)

      if (!game) {
        toast.error('Não foi possível conectar o jogo ao PokeHub. Tente de novo.')
        navigate('/play', { replace: true })
        return
      }

      try {
        const user = await game.completeSignIn()
        // Connecting by itself is expected on every first visit: no need to announce it.
        if (!isAutoSignIn(user)) toast.success(`${game.name} conectado ao PokeHub.`)
      } catch (error) {
        // A silent attempt the player has to finish leaves the connect button, without an error.
        if (!(isAutoSignIn(error) && needsThePlayer(error))) {
          toast.error(`Não foi possível conectar o ${game.name} ao PokeHub.`)
        }
      }

      if (!cancelled) navigate(`/play/${game.slug}`, { replace: true })
    }

    finish(games.data).catch(() => undefined)

    return () => { cancelled = true }
  }, [games.data, navigate])

  if (games.isLoading || isGameSignInCallback()) {
    return <PageLoading />
  }

  return (
    <>
      <Seo title='Jogar' description='Os jogos conectados ao PokeHub' name='pokemon.app' type='user' />

      <div className='mx-auto flex w-full max-w-5xl flex-col gap-6'>
        <h1 className='text-3xl font-bold tracking-tight'>Jogar</h1>

        {games.data?.length === 0 && (
          <div className='flex flex-col items-center gap-3 rounded-2xl border p-10 text-center text-muted-foreground'>
            <Gamepad2 className='size-10' />
            Nenhum jogo disponível ainda.
          </div>
        )}

        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          {games.data?.map((game) => <GameCard key={game.id} game={game} />)}
        </div>
      </div>
    </>
  )
}
