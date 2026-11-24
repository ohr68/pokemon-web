import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { apiUrl, type GameDetails } from '@/api/pokehub/games.ts'
import { Seo } from '@/components/seo.tsx'
import { usePermissions } from '@/hooks/use-permissions.ts'
import { readsSaveOf } from '@/lib/gen3/save-games.ts'
import { GameControls } from './game-controls.tsx'
import { GameHeader } from './game-header.tsx'
import { GameSync } from './game-sync.tsx'
import { GbaEmulator, type EmulatorStatus, type GbaEmulatorHandle } from './gba-emulator.tsx'
import { StartScreen } from './start-screen.tsx'
import { useGameRom } from './use-game-rom.ts'

export function GamePage ({ game }: { game: GameDetails }) {
  const { isAdmin } = usePermissions()
  const emulator = useRef<GbaEmulatorHandle>(null)
  const screen = useRef<HTMLDivElement>(null)
  const { rom, download } = useGameRom(game)
  const [status, setStatus] = useState<EmulatorStatus>('loading')

  const onStatusChange = useCallback((next: EmulatorStatus) => setStatus(next), [])

  function handleStart () {
    emulator.current?.start().catch((error: Error) => toast.error(error.message))
  }

  function handleFullscreen () {
    screen.current?.requestFullscreen().catch(() => toast.error('Este navegador não permitiu a tela cheia.'))
  }

  const isRunning = status === 'running'

  return (
    <>
      <Seo title={game.name} description={game.description ?? 'Jogar no PokeHub'} name='pokemon.app' type='user' />

      <div className='mx-auto flex w-full max-w-5xl flex-col gap-6'>
        <div className='flex items-center gap-3'>
          <Link to='/play' aria-label='Voltar aos jogos' className='text-muted-foreground hover:text-foreground'>
            <ArrowLeft className='size-5' />
          </Link>
          <h1 className='text-3xl font-bold tracking-tight'>Jogar</h1>
        </div>

        <section className='overflow-hidden rounded-2xl border bg-card'>
          <GameHeader game={game} />

          <div className='p-3'>
            <div ref={screen} className='relative overflow-hidden rounded-xl border bg-black [&:fullscreen]:flex [&:fullscreen]:items-center [&:fullscreen]:rounded-none [&:fullscreen]:border-0'>
              {rom
                ? (
                  <GbaEmulator
                    ref={emulator}
                    rom={rom.bytes}
                    gameName={`gba-${rom.info.gameCode}`}
                    onStatusChange={onStatusChange}
                    className='rounded-none border-0'
                  />
                  )
                : <div className='w-full' style={{ aspectRatio: '3 / 2' }} />}

              {!isRunning && (
                <StartScreen
                  game={game}
                  canStart={rom !== null && status === 'loaded'}
                  message={!game.rom
                    ? (isAdmin ? 'Envie a ROM na página do jogo para jogar.' : 'Este jogo ainda não tem ROM.')
                    : download !== null
                      ? `Baixando a ROM... ${Math.round(download * 100)}%`
                      : status === 'busy'
                        ? 'Este jogo já está aberto em outra aba. Feche-a para jogar aqui.'
                        : status === 'error' ? 'O emulador parou. Recarregue a página.' : null}
                  onStart={handleStart}
                />
              )}
            </div>
          </div>

          <GameControls emulator={emulator} canFullscreen={rom !== null} onFullscreen={handleFullscreen} />
        </section>

        {rom && readsSaveOf(game.slug, rom.info.gameCode) && (
          <GameSync key={game.slug} game={game} emulator={emulator} isRunning={isRunning} isElsewhere={status === 'busy'} />
        )}

        {game.screenshotUrls.length > 0 && (
          <div className='flex gap-3 overflow-x-auto pb-1'>
            {game.screenshotUrls.map((url) => (
              <img key={url} src={apiUrl(url)} alt='' className='h-36 shrink-0 rounded-xl border object-cover' />
            ))}
          </div>
        )}

        <p className='text-sm text-muted-foreground'>Saves e estados rápidos ficam neste navegador.</p>
      </div>
    </>
  )
}
