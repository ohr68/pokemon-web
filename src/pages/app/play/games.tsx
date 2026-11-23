import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Gamepad2 } from 'lucide-react'
import { toast } from 'sonner'
import { Seo } from '@/components/seo.tsx'
import { PageLoading } from '@/components/page-loading.tsx'
import { fetchGames } from '@/api/pokehub/games.ts'
import { completeFireRedSignIn, isFireRedCallback } from '@/lib/firered-auth.ts'
import { GameCard } from './game-card.tsx'

// The games trainers can play, as the admin set them up.
export function Games () {
  const navigate = useNavigate()
  const games = useQuery({ queryKey: ['pokehub', 'games'], queryFn: fetchGames })

  // Back from connecting FireRed to PokeHub (its sign-in returns to /play): finish it there.
  useEffect(() => {
    if (!isFireRedCallback()) return

    completeFireRedSignIn()
      .then(() => toast.success('FireRed conectado ao PokeHub.'))
      .catch(() => toast.error('Não foi possível conectar o FireRed ao PokeHub.'))
      .finally(() => navigate('/play/firered', { replace: true }))
  }, [navigate])

  if (games.isLoading || isFireRedCallback()) {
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
