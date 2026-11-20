import { useEffect, useState, type RefObject } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Link2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import type { User } from 'oidc-client-ts'
import { Button } from '@/components/ui/button.tsx'
import { fireRedUserManager } from '@/lib/firered-auth.ts'
import { removeLeftGame, syncFireRedSave, type SyncProgress, type SyncResult } from '@/lib/gen3/firered-sync.ts'
import { PokemonMini } from '@/components/pokemon/pokemon-mini.tsx'
import { Gen3SaveError } from '@/lib/gen3/save-reader.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'
import { SaveBackups, saveBackupsQueryKey } from './save-backups.tsx'
import { FireRedTransfer } from './firered-transfer.tsx'

export interface FireRedSyncProps {
  emulator: RefObject<GbaEmulatorHandle | null>
}

// Brings the Pokémon from the FireRed save into PokeHub, as the FireRed game.
export function FireRedSync ({ emulator }: FireRedSyncProps) {
  const [user, setUser] = useState<User | null>(null)
  const [progress, setProgress] = useState<SyncProgress | null>(null)
  const [result, setResult] = useState<SyncResult | null>(null)
  const [isRemoving, setIsRemoving] = useState(false)
  const queryClient = useQueryClient()

  useEffect(() => {
    fireRedUserManager.getUser().then((u) => setUser(u && !u.expired ? u : null)).catch(() => setUser(null))

    // The sign-in callback on this page may finish after the first read.
    const onUserLoaded = (u: User) => setUser(u)
    fireRedUserManager.events.addUserLoaded(onUserLoaded)
    return () => fireRedUserManager.events.removeUserLoaded(onUserLoaded)
  }, [])

  async function handleSync () {
    if (!emulator.current) return

    // Started right away, inside the click, so the browser allows the game's sound.
    const started = emulator.current.start()

    setResult(null)
    setProgress({ done: 0, total: 0 })

    try {
      await started
      const save = await emulator.current.getSave()
      setResult(await syncFireRedSave(save, setProgress))
      await queryClient.invalidateQueries({ queryKey: saveBackupsQueryKey })
    } catch (error) {
      const message = error instanceof Gen3SaveError || error instanceof Error
        ? getProblem(error)?.detail ?? error.message
        : 'The sync failed.'
      toast.error(message)
    } finally {
      setProgress(null)
    }
  }

  async function handleRemove () {
    if (!result) return

    setIsRemoving(true)

    try {
      const removed = await removeLeftGame(result.presentCatchKeys)
      toast.success(`${removed} Pokémon removed from PokeHub.`)
      setResult({ ...result, leftGame: [] })
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? 'Could not remove them.')
    } finally {
      setIsRemoving(false)
    }
  }

  return (
    <section className='flex flex-col gap-3 rounded-xl border p-4'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='flex flex-col'>
          <h2 className='font-semibold'>Sync to PokeHub</h2>
          <p className='text-sm text-muted-foreground'>
            Backs up your save file on PokeHub and brings your party and PC boxes into your FireRed
            save there. Save in the game first: the sync reads the last in-game save.
          </p>
        </div>

        {user
          ? (
            <Button onClick={handleSync} disabled={progress !== null}>
              <RefreshCw className={progress ? 'size-4 animate-spin' : 'size-4'} />
              {progress ? `Syncing ${progress.done}/${progress.total}` : 'Sync Pokémon'}
            </Button>
            )
          : (
            // Signs in with FireRed's own client; Keycloak remembers the PokeHub session.
            <Button variant='outline' onClick={() => fireRedUserManager.signinRedirect()}>
              <Link2 className='size-4' /> Connect FireRed to PokeHub
            </Button>
            )}
      </div>

      {result && (
        <p className='text-sm text-muted-foreground'>
          {result.backup.isNew ? 'Save file backed up on PokeHub' : 'Save file unchanged since the last backup'}{' '}
          ({new Date(result.backup.uploadedOnUtc).toLocaleString()}).
        </p>
      )}

      {result && (
        <p className='text-sm'>
          Found <strong>{result.found}</strong> Pokémon: <strong>{result.added}</strong> new in PokeHub,{' '}
          {result.alreadySynced} already there{result.skipped > 0 ? `, ${result.skipped} skipped (eggs or unreadable)` : ''}.{' '}
          <Link to='/my-pokemon' className='underline underline-offset-4'>See them in Meus Pokémons</Link>
        </p>
      )}

      {result && result.leftGame.length > 0 && (
        <div className='flex flex-col gap-3 rounded-lg border border-amber-500/40 bg-amber-500/5 p-3'>
          <p className='text-sm'>
            <strong>{result.leftGame.length}</strong> Pokémon synced before are no longer in your FireRed save
            (released or traded away in the game). Remove them from PokeHub too?
          </p>
          <div className='grid grid-cols-3 gap-2 sm:grid-cols-6'>
            {result.leftGame.map((p) => <PokemonMini key={p.id} {...p} />)}
          </div>
          <div className='flex gap-2'>
            <Button variant='destructive' disabled={isRemoving} onClick={handleRemove}>Remove from PokeHub</Button>
            <Button variant='outline' disabled={isRemoving} onClick={() => setResult({ ...result, leftGame: [] })}>Keep them</Button>
          </div>
        </div>
      )}

      {user && <FireRedTransfer emulator={emulator} />}

      {user && <SaveBackups emulator={emulator} />}
    </section>
  )
}
