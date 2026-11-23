import type { RefObject } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button.tsx'
import { fireRedUserManager } from '@/lib/firered-auth.ts'
import { listBackups } from '@/lib/gen3/firered-sync.ts'
import { AutoSync } from './auto-sync.tsx'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'
import { LeftGamePrompt } from './left-game-prompt.tsx'
import { saveBackupsQueryKey } from './save-query-keys.ts'
import { SaveTools } from './save-tools.tsx'
import { SyncResultSummary } from './sync-result-summary.tsx'
import { SyncStatus } from './sync-status.tsx'
import { useFireRedSync } from './use-firered-sync.ts'
import { useFireRedUser } from './use-firered-user.ts'

export interface FireRedSyncProps {
  emulator: RefObject<GbaEmulatorHandle | null>
  isRunning: boolean
  // The game is open in another tab.
  isElsewhere: boolean
}

// Brings the Pokémon from the FireRed save into PokeHub, as the FireRed game.
export function FireRedSync ({ emulator, isRunning, isElsewhere }: FireRedSyncProps) {
  const user = useFireRedUser()
  const { progress, result, outcome, setOutcome, handleSync, syncInBackground, clearLeftGame } = useFireRedSync(emulator, user, isRunning)
  // Shared with the Backups tab: the status falls back on it until the first sync here.
  const backups = useQuery({ queryKey: saveBackupsQueryKey, queryFn: listBackups, enabled: user !== null })

  return (
    <section className='flex flex-col gap-4 rounded-2xl border bg-card p-5'>
      <div className='flex flex-wrap items-center gap-4'>
        <Link2 className='size-6 shrink-0 text-muted-foreground' />
        <div className='flex min-w-40 flex-1 flex-col gap-0.5'>
          <h2 className='text-lg font-semibold'>Save no PokeHub</h2>
          {user
            ? <SyncStatus progress={progress} outcome={outcome} isRunning={isRunning} isElsewhere={isElsewhere} lastBackupUtc={backups.data?.[0]?.uploadedOnUtc ?? null} />
            : <p className='text-sm text-muted-foreground'>Conecte o jogo para sincronizar seu save.</p>}
        </div>

        {user
          ? (
            <Button onClick={handleSync} disabled={progress !== null || isElsewhere}>
              <RefreshCw className={progress ? 'size-4 animate-spin' : 'size-4'} />
              Sincronizar agora
            </Button>
            )
          : (
            // Signs in with FireRed's own client; Keycloak remembers the PokeHub session.
            <Button variant='outline' onClick={() => fireRedUserManager.signinRedirect()}>
              Conectar ao PokeHub
            </Button>
            )}
      </div>

      {user && <AutoSync key={user.profile.sub} emulator={emulator} userId={user.profile.sub} isRunning={isRunning} onSync={syncInBackground} onOutcome={setOutcome} />}

      {result && <SyncResultSummary result={result} />}

      {result && result.leftGame.length > 0 && <LeftGamePrompt result={result} onResolved={clearLeftGame} />}

      {user && <SaveTools emulator={emulator} isRunning={isRunning} isElsewhere={isElsewhere} />}
    </section>
  )
}
