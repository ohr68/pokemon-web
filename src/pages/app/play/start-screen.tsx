import { ExternalLink, Play as PlayIcon } from 'lucide-react'
import { Button } from '@/components/ui/button.tsx'
import { Spinner } from '@/components/ui/spinner.tsx'
import { type GameDetails } from '@/api/pokehub/games.ts'
import { GameIcon } from '@/components/icons/game-icon.tsx'

interface StartScreenProps {
  game: GameDetails
  canStart: boolean
  message: string | null
  onStart: () => void
}

// Covers the emulator until the game starts: a red glow on a faint grid, like the cartridge
// slot lighting up.
export function StartScreen ({ game, canStart, message, onStart }: StartScreenProps) {
  const isExternal = !game.rom && new URL(game.url).origin !== window.location.origin

  return (
    <div
      className='absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 bg-black px-4 text-center'
      style={{
        backgroundImage: [
          'radial-gradient(ellipse at center, rgba(239, 68, 68, 0.28), transparent 60%)',
          'linear-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 1px)',
          'linear-gradient(90deg, rgba(255, 255, 255, 0.025) 1px, transparent 1px)'
        ].join(','),
        backgroundSize: '100% 100%, 6px 6px, 6px 6px'
      }}
    >
      <GameIcon
        iconUrl={game.iconUrl}
        className='size-16 rounded-xl shadow-lg shadow-red-500/30 sm:size-20'
        defaultIconClassName='w-24 text-red-500 shadow-none drop-shadow-[0_0_12px_rgba(239,68,68,0.6)] sm:w-28'
      />
      <h2 className='text-2xl font-bold text-white sm:text-4xl'>{game.name}</h2>
      {isExternal
        ? (
          // A game that runs on its own site (not from a ROM here) opens there.
          <Button size='lg' asChild className='h-14 rounded-full px-10 text-lg font-semibold shadow-lg shadow-red-500/30'>
            <a href={game.url} target='_blank' rel='noreferrer'><ExternalLink className='size-5' /> Abrir jogo</a>
          </Button>
          )
        : message
          ? <p className='flex items-center gap-2 text-sm text-zinc-300'>{message.startsWith('Baixando') && <Spinner className='size-4' />}{message}</p>
          : (
            <Button
              size='lg'
              onClick={onStart}
              disabled={!canStart}
              className='h-14 rounded-full px-10 text-lg font-semibold shadow-lg shadow-red-500/30'
            >
              {canStart ? <PlayIcon className='size-5 fill-current' /> : <Spinner className='size-5' />}
              {canStart ? 'Iniciar jogo' : 'Carregando...'}
            </Button>
            )}
    </div>
  )
}
