import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { apiUrl, type GameDetails } from '@/api/pokehub/games.ts'
import { Seo } from '@/components/seo.tsx'
import { GameHeader } from './game-header.tsx'
import { Gen7SaveSync } from './gen7-save-sync.tsx'

// A Gen 7 game's page: played on a console or in the Azahar app, so instead of an emulator
// it takes the game's save.
export function Gen7GamePage ({ game }: { game: GameDetails }) {
  return (
    <>
      <Seo title={game.name} description={game.description ?? 'Seu save no PokeHub'} name='pokemon.app' type='user' />

      <div className='mx-auto flex w-full max-w-5xl flex-col gap-6'>
        <div className='flex items-center gap-3'>
          <Link to='/play' aria-label='Voltar aos jogos' className='text-muted-foreground hover:text-foreground'>
            <ArrowLeft className='size-5' />
          </Link>
          <h1 className='text-3xl font-bold tracking-tight'>Jogar</h1>
        </div>

        <section className='overflow-hidden rounded-2xl border bg-card'>
          <GameHeader game={game} isPlayedElsewhere />
        </section>

        <Gen7SaveSync key={game.slug} game={game} />

        {game.screenshotUrls.length > 0 && (
          <div className='flex gap-3 overflow-x-auto pb-1'>
            {game.screenshotUrls.map((url) => (
              <img key={url} src={apiUrl(url)} alt='' className='h-36 shrink-0 rounded-xl border object-cover' />
            ))}
          </div>
        )}
      </div>
    </>
  )
}
