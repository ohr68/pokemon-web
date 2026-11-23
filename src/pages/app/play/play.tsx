import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Expand, ExternalLink, Gamepad2, MoreHorizontal, Play as PlayIcon, Settings, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Seo } from '@/components/seo.tsx'
import { PageLoading } from '@/components/page-loading.tsx'
import { Button } from '@/components/ui/button.tsx'
import { Spinner } from '@/components/ui/spinner.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu.tsx'
import { apiUrl, downloadRom, fetchGame, type GameDetails } from '@/api/pokehub/games.ts'
import { GameIcon } from '@/components/icons/game-icon.tsx'
import { usePermissions } from '@/hooks/use-permissions.ts'
import { cacheRom, forgetCachedRom, loadCachedRom, readRomInfo, type RomInfo } from '@/lib/rom-storage.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { GbaEmulator, type EmulatorStatus, type GbaEmulatorHandle } from './gba-emulator.tsx'
import { FireRedSync } from './firered-sync.tsx'

interface LoadedRom {
  bytes: ArrayBuffer
  info: RomInfo
}

// A game's page: its ROM comes from PokeHub (cached in this browser until the admin
// uploads a new one) and runs in the emulator.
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

  // Keyed by the ROM's version, so a new ROM starts a fresh emulator.
  return <GamePage key={game.data.rom?.sha256 ?? 'no-rom'} game={game.data} />
}

function GamePage ({ game }: { game: GameDetails }) {
  const { isAdmin } = usePermissions()
  const emulator = useRef<GbaEmulatorHandle>(null)
  const screen = useRef<HTMLDivElement>(null)
  const [rom, setRom] = useState<LoadedRom | null>(null)
  const [download, setDownload] = useState<number | null>(null)
  const [status, setStatus] = useState<EmulatorStatus>('loading')
  const [controls, setControls] = useState<Array<{ button: string, key: string }>>([])

  // The cached copy when it is still the current ROM; otherwise download and cache it.
  useEffect(() => {
    if (!game.rom) return
    const { sha256 } = game.rom
    let cancelled = false

    async function load () {
      let bytes = await loadCachedRom(game.slug, sha256).catch(() => null)

      if (!bytes) {
        setDownload(0)
        bytes = await downloadRom(game.slug, (share) => { if (!cancelled) setDownload(share) })
        await cacheRom(game.slug, sha256, bytes).catch(() => undefined)
      }

      const info = readRomInfo(bytes)
      if (!info) throw new Error('A ROM deste jogo não é uma ROM de GBA válida.')

      if (!cancelled) setRom({ bytes, info })
    }

    load()
      .catch((error) => toast.error(getProblem(error)?.detail ?? (error instanceof Error ? error.message : 'Não foi possível carregar a ROM.')))
      .finally(() => { if (!cancelled) setDownload(null) })

    return () => { cancelled = true }
  }, [game.slug, game.rom])

  const onStatusChange = useCallback((next: EmulatorStatus) => setStatus(next), [])

  function handleStart () {
    emulator.current?.start().catch((error: Error) => toast.error(error.message))
  }

  async function handleForgetCache () {
    await forgetCachedRom(game.slug)
    toast.success('ROM removida do cache deste navegador. Ela será baixada de novo na próxima visita.')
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
          <header className='flex items-center gap-4 border-b px-5 py-4'>
            <GameIcon iconUrl={game.iconUrl} className='size-10 shrink-0 rounded-lg' defaultIconClassName='text-muted-foreground' />
            <div className='flex min-w-0 flex-1 flex-col'>
              <span className='truncate text-lg font-semibold'>{game.name}</span>
              <span className='truncate text-sm text-muted-foreground'>
                {game.rom ? 'ROM armazenada neste navegador' : new URL(game.url).origin !== window.location.origin ? 'Roda no próprio site' : 'Sem ROM ainda'}
              </span>
            </div>
            {isAdmin && (
              <Button variant='outline' asChild>
                <Link to={`/admin/games/${game.id}`}>Trocar ROM</Link>
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant='outline' size='icon' aria-label='Mais opções'>
                  <MoreHorizontal className='size-4' />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end'>
                <DropdownMenuItem onClick={handleForgetCache} disabled={!game.rom}>
                  <Trash2 className='size-4' /> Limpar cache da ROM
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link to={`/admin/games/${game.id}`}><Settings className='size-4' /> Gerenciar jogo</Link>
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </header>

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

          <footer className='flex items-center justify-between px-5 pb-4'>
            <DropdownMenu onOpenChange={(open) => { if (open) setControls(emulator.current?.getControls() ?? []) }}>
              <DropdownMenuTrigger asChild>
                <Button variant='ghost' className='gap-2'><Gamepad2 className='size-5' /> Controles</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='start' className='min-w-48'>
                <DropdownMenuLabel>Teclado</DropdownMenuLabel>
                {controls.length === 0 && <p className='px-2 pb-2 text-sm text-muted-foreground'>Inicie o jogo para ver os controles.</p>}
                <dl className='grid grid-cols-2 gap-x-4 gap-y-1 px-2 pb-2 text-sm'>
                  {controls.map(({ button, key }) => (
                    <div key={button} className='contents'>
                      <dt className='text-muted-foreground'>{button}</dt>
                      <dd className='font-mono font-semibold'>{key}</dd>
                    </div>
                  ))}
                </dl>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant='ghost' className='gap-2' onClick={handleFullscreen} disabled={!rom}>
              <Expand className='size-5' /> Tela cheia
            </Button>
          </footer>
        </section>

        {rom?.info.isFireRed && <FireRedSync emulator={emulator} isRunning={isRunning} isElsewhere={status === 'busy'} />}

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

interface StartScreenProps {
  game: GameDetails
  canStart: boolean
  message: string | null
  onStart: () => void
}

// Covers the emulator until the game starts: a red glow on a faint grid, like the cartridge
// slot lighting up.
function StartScreen ({ game, canStart, message, onStart }: StartScreenProps) {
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
