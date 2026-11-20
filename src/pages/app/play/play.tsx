import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Gamepad2, HardDrive, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Seo } from '@/components/seo.tsx'
import { PageLoading } from '@/components/page-loading.tsx'
import { Button } from '@/components/ui/button.tsx'
import { forgetRom, loadRom, readRomInfo, saveRom, type StoredRom } from '@/lib/rom-storage.ts'
import { GbaEmulator, type GbaEmulatorHandle } from './gba-emulator.tsx'
import { FireRedSync } from './firered-sync.tsx'
import { fireRedUserManager, isFireRedCallback } from '@/lib/firered-auth.ts'
import { useNavigate } from 'react-router-dom'

export function Play () {
  const [rom, setRom] = useState<StoredRom | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const fileInput = useRef<HTMLInputElement>(null)
  const emulator = useRef<GbaEmulatorHandle>(null)
  const navigate = useNavigate()

  // Back from connecting FireRed to PokeHub: finish its sign-in and clean the URL.
  useEffect(() => {
    if (!isFireRedCallback()) return

    fireRedUserManager.signinRedirectCallback()
      .then(() => toast.success('FireRed is connected to PokeHub.'))
      .catch(() => toast.error('Connecting FireRed to PokeHub failed.'))
      .finally(() => navigate('/play', { replace: true }))
  }, [navigate])

  useEffect(() => {
    loadRom()
      .then(setRom)
      .catch(() => toast.error('Could not read the ROM saved in this browser.'))
      .finally(() => setIsLoading(false))
  }, [])

  async function handleFile (event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    try {
      setRom(await saveRom(file))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load this ROM.')
    }
  }

  async function handleForget () {
    await forgetRom()
    setRom(null)
    toast.success('ROM removed from this browser.')
  }

  if (isLoading) {
    return <PageLoading />
  }

  const info = rom ? readRomInfo(rom.bytes) : null

  return (
    <>
      <Seo title='Jogar' description='Play your own GBA game in the browser' name='pokemon.app' type='user' />

      <input ref={fileInput} type='file' accept='.gba' className='hidden' onChange={handleFile} />

      <div className='mx-auto flex w-full max-w-5xl flex-col gap-4'>
        <h1 className='text-2xl font-semibold'>Jogar</h1>

        {!rom && (
          <div className='flex flex-col items-center gap-4 rounded-xl border p-8 text-center'>
            <Gamepad2 className='size-10 text-muted-foreground' />
            <div className='flex max-w-md flex-col gap-2'>
              <h2 className='text-lg font-semibold'>Play FireRed with your own ROM</h2>
              <p className='text-sm text-muted-foreground'>
                Choose a .gba file you dumped from a cartridge you own. It stays in this browser:
                it's never uploaded to PokeHub or anywhere else.
              </p>
            </div>
            <Button onClick={() => fileInput.current?.click()}>
              <Upload className='size-4' /> Choose ROM
            </Button>
          </div>
        )}

        {rom && info && (
          <>
            <div className='flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4'>
              <div className='flex min-w-0 items-center gap-3'>
                <HardDrive className='size-5 shrink-0 text-muted-foreground' />
                <div className='flex min-w-0 flex-col'>
                  <span className='truncate font-semibold'>
                    {info.isFireRed ? 'Pokémon FireRed' : info.title || rom.fileName}
                  </span>
                  <span className='truncate text-xs text-muted-foreground'>
                    {rom.fileName} · {info.gameCode} · stored only in this browser
                  </span>
                </div>
              </div>
              <div className='flex gap-2'>
                <Button variant='outline' onClick={() => fileInput.current?.click()}>Change ROM</Button>
                <Button variant='ghost' size='icon' onClick={handleForget} aria-label='Forget ROM'>
                  <Trash2 className='size-4' />
                </Button>
              </div>
            </div>

            {!info.isFireRed && (
              <p className='text-sm text-muted-foreground'>
                This isn't FireRed. It will play, but syncing Pokémon to PokeHub will only support FireRed.
              </p>
            )}

            {/* Keyed by game, so changing ROM starts a fresh emulator. */}
            <GbaEmulator
              key={`${info.gameCode}-${rom.fileName}`}
              ref={emulator}
              rom={rom.bytes}
              gameName={`gba-${info.gameCode}`}
            />

            {info.isFireRed && <FireRedSync emulator={emulator} />}

            <p className='text-xs text-muted-foreground'>
              In-game saves and save states are kept in this browser. Use the emulator's menu to see or change the controls.
            </p>
          </>
        )}
      </div>
    </>
  )
}
