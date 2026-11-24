import { useEffect, useState, type RefObject } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button.tsx'
import { connectGame, type ConnectedGame } from '@/lib/game-connection.ts'
import { listBackups } from '@/lib/gen3/save-sync.ts'
import { AutoSync } from './auto-sync.tsx'
import { GameConnectionContext } from './game-connection-context.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'
import { LeftGamePrompt } from './left-game-prompt.tsx'
import { saveBackupsQueryKey } from './save-query-keys.ts'
import { SaveTools } from './save-tools.tsx'
import { SyncResultSummary } from './sync-result-summary.tsx'
import { SyncStatus } from './sync-status.tsx'
import { useGameSync } from './use-game-sync.ts'
import { useGameUser } from './use-game-user.ts'

export interface GameSyncProps {
  game: ConnectedGame
  emulator: RefObject<GbaEmulatorHandle | null>
  isRunning: boolean
  // The game is open in another tab.
  isElsewhere: boolean
}

// Brings the Pokémon from the game's save into PokeHub, signed in as that game. Everything
// below it (transfers, the bag, backups, settings) works on this game only.
export function GameSync ({ game: details, emulator, isRunning, isElsewhere }: GameSyncProps) {
  const game = connectGame(details)
  const { user, isChecked } = useGameUser(game)
  const [isConnecting, setIsConnecting] = useState(false)

  // Not connected yet: connect by itself as the page opens, before the game can start. Once per
  // tab; if Keycloak says no, the button below is there.
  useEffect(() => {
    if (!isChecked || user || isRunning || !game.canAutoConnect()) return

    setIsConnecting(true)
    game.autoConnect().catch(() => setIsConnecting(false))
  }, [isChecked, user, isRunning, game])
  const { progress, result, outcome, setOutcome, handleSync, syncInBackground, clearLeftGame } = useGameSync(game, emulator, user, isRunning)
  // Shared with the Backups tab: the status falls back on it until the first sync here.
  const backups = useQuery({ queryKey: saveBackupsQueryKey(game), queryFn: () => listBackups(game), enabled: user !== null })

  return (
    <GameConnectionContext value={game}>
      <section className='flex flex-col gap-4 rounded-2xl border bg-card p-5'>
        <div className='flex flex-wrap items-center gap-4'>
          <Link2 className='size-6 shrink-0 text-muted-foreground' />
          <div className='flex min-w-40 flex-1 flex-col gap-0.5'>
            <h2 className='text-lg font-semibold'>Save no PokeHub</h2>
            {user
              ? <SyncStatus progress={progress} outcome={outcome} isRunning={isRunning} isElsewhere={isElsewhere} lastBackupUtc={backups.data?.[0]?.uploadedOnUtc ?? null} />
              : <p className='text-sm text-muted-foreground'>{isConnecting ? 'Conectando ao PokeHub...' : 'Conecte o jogo para sincronizar seu save.'}</p>}
          </div>

          {user
            ? (
              <Button onClick={handleSync} disabled={progress !== null || isElsewhere}>
                <RefreshCw className={progress ? 'size-4 animate-spin' : 'size-4'} />
                Sincronizar agora
              </Button>
              )
            : (
          // Signs in with the game's own client; Keycloak remembers the PokeHub session.
              <Button variant='outline' disabled={isConnecting} onClick={() => game.userManager.signinRedirect()}>
                Conectar ao PokeHub
              </Button>
              )}
        </div>

        {user && <AutoSync key={user.profile.sub} emulator={emulator} storageKey={game.storageKey(`autoSync.${user.profile.sub}`)} isRunning={isRunning} onSync={syncInBackground} onOutcome={setOutcome} />}

        {result && <SyncResultSummary result={result} />}

        {result && result.leftGame.length > 0 && <LeftGamePrompt result={result} onResolved={clearLeftGame} />}

        {user && <SaveTools emulator={emulator} isRunning={isRunning} isElsewhere={isElsewhere} />}
      </section>
    </GameConnectionContext>
  )
}
