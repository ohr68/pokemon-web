import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Gamepad2 } from 'lucide-react'
import { toast } from 'sonner'
import { Seo } from '@/components/seo.tsx'
import { PageLoading } from '@/components/page-loading.tsx'
import { apiUrl, fetchGames, type Game } from '@/api/pokehub/games.ts'
import { CartridgeIcon } from '@/components/icons/cartridge-icon.tsx'
import { GameIcon } from '@/components/icons/game-icon.tsx'
import { completeFireRedSignIn, isFireRedCallback } from '@/lib/firered-auth.ts'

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

function GameCard ({ game }: { game: Game }) {
  return (
    <Link
      to={`/play/${game.slug}`}
      className='group flex flex-col overflow-hidden rounded-2xl border bg-card transition-colors hover:border-primary/60'
    >
      <div className='relative aspect-video overflow-hidden bg-[radial-gradient(ellipse_at_center,rgba(239,68,68,0.35),transparent_65%)] bg-black'>
        {game.coverUrl
          ? <img src={apiUrl(game.coverUrl)} alt='' className='size-full object-cover transition-transform duration-300 group-hover:scale-105' />
          : <CartridgeIcon className='absolute inset-0 m-auto h-auto w-24 text-red-500/80 drop-shadow-[0_0_10px_rgba(239,68,68,0.5)]' />}
      </div>
      <div className='flex items-start gap-3 p-4'>
        {game.iconUrl
          ? <GameIcon iconUrl={game.iconUrl} className='size-10 shrink-0 rounded-lg ring-1 ring-border' />
          : <span className='flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted'><CartridgeIcon className='w-7 text-muted-foreground' /></span>}
        <div className='flex min-w-0 flex-col gap-0.5'>
          <span className='truncate font-semibold'>{game.name}</span>
          {game.description && <span className='line-clamp-2 text-sm text-muted-foreground'>{game.description}</span>}
        </div>
      </div>
    </Link>
  )
}
