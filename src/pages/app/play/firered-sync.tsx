import { useEffect, useState, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import { Link2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import type { User } from 'oidc-client-ts'
import { Button } from '@/components/ui/button.tsx'
import { fireRedUserManager } from '@/lib/firered-auth.ts'
import { syncFireRedSave, type SyncProgress, type SyncResult } from '@/lib/gen3/firered-sync.ts'
import { Gen3SaveError } from '@/lib/gen3/save-reader.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'

export interface FireRedSyncProps {
  emulator: RefObject<GbaEmulatorHandle | null>
}

// Brings the Pokémon from the FireRed save into PokeHub, as the FireRed game.
export function FireRedSync ({ emulator }: FireRedSyncProps) {
  const [user, setUser] = useState<User | null>(null)
  const [progress, setProgress] = useState<SyncProgress | null>(null)
  const [result, setResult] = useState<SyncResult | null>(null)

  useEffect(() => {
    fireRedUserManager.getUser().then((u) => setUser(u && !u.expired ? u : null)).catch(() => setUser(null))
  }, [])

  async function handleSync () {
    if (!emulator.current) return

    setResult(null)
    setProgress({ done: 0, total: 0 })

    try {
      const save = await emulator.current.getSave()
      setResult(await syncFireRedSave(save, setProgress))
    } catch (error) {
      const message = error instanceof Gen3SaveError || error instanceof Error
        ? getProblem(error)?.detail ?? error.message
        : 'The sync failed.'
      toast.error(message)
    } finally {
      setProgress(null)
    }
  }

  return (
    <section className='flex flex-col gap-3 rounded-xl border p-4'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='flex flex-col'>
          <h2 className='font-semibold'>Sync to PokeHub</h2>
          <p className='text-sm text-muted-foreground'>
            Brings your party and PC boxes into your FireRed save on PokeHub. Save in the game first:
            the sync reads the last in-game save.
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
        <p className='text-sm'>
          Found <strong>{result.found}</strong> Pokémon: <strong>{result.added}</strong> new in PokeHub,{' '}
          {result.alreadySynced} already there{result.skipped > 0 ? `, ${result.skipped} skipped (eggs or unreadable)` : ''}.{' '}
          <Link to='/my-pokemon' className='underline underline-offset-4'>See them in Meus Pokémons</Link>
        </p>
      )}
    </section>
  )
}
