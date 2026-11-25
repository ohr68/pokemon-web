import { useEffect, useState, type ChangeEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { connectGame, type ConnectedGame } from '@/lib/game-connection.ts'
import { listBackups, type SyncProgress, type SyncResult } from '@/lib/gen3/save-sync.ts'
import { syncGen7Save } from '@/lib/gen7/save-sync.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { Button } from '@/components/ui/button.tsx'
import { GameConnectionContext } from './game-connection-context.ts'
import { LeftGamePrompt } from './left-game-prompt.tsx'
import { saveBackupsQueryKey } from './save-query-keys.ts'
import { SyncResultSummary } from './sync-result-summary.tsx'
import { useGameUser } from './use-game-user.ts'

// A Gen 7 game's save, uploaded by the player: the game runs elsewhere, so PokeHub reads the
// save it's given, signed in as that game, and never changes it.
export function Gen7SaveSync ({ game: details }: { game: ConnectedGame }) {
  const game = connectGame(details)
  const { user, isChecked } = useGameUser(game)
  const [isConnecting, setIsConnecting] = useState(false)
  const [progress, setProgress] = useState<SyncProgress | null>(null)
  const [result, setResult] = useState<SyncResult | null>(null)
  const queryClient = useQueryClient()
  const backups = useQuery({ queryKey: saveBackupsQueryKey(game), queryFn: () => listBackups(game), enabled: user !== null })

  // Connects by itself as the page opens, once per tab, like a GBA game's page.
  useEffect(() => {
    if (!isChecked || user || !game.canAutoConnect()) return

    setIsConnecting(true)
    game.autoConnect().catch(() => setIsConnecting(false))
  }, [isChecked, user, game])

  async function handleFile (event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setResult(null)
    setProgress({ done: 0, total: 0 })

    try {
      setResult(await syncGen7Save(game, await file.arrayBuffer(), setProgress))
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: saveBackupsQueryKey(game) }),
        queryClient.invalidateQueries({ queryKey: ['pokehub'] })
      ])
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? (error instanceof Error ? error.message : 'A sincronização falhou.'))
    } finally {
      setProgress(null)
    }
  }

  const lastBackup = backups.data?.[0]?.uploadedOnUtc

  return (
    <GameConnectionContext value={game}>
      <section className='flex flex-col gap-4 rounded-2xl border bg-card p-5'>
        <div className='flex flex-wrap items-center gap-4'>
          <Link2 className='size-6 shrink-0 text-muted-foreground' />
          <div className='flex min-w-40 flex-1 flex-col gap-0.5'>
            <h2 className='text-lg font-semibold'>Save no PokeHub</h2>
            <p className='text-sm text-muted-foreground'>
              {!user
                ? (isConnecting ? 'Conectando ao PokeHub...' : 'Conecte o jogo para enviar seu save.')
                : progress
                  ? `Sincronizando... ${progress.done}/${progress.total} Pokémon`
                  : lastBackup ? `Último save enviado: ${new Date(lastBackup).toLocaleString()}.` : 'Nenhum save enviado ainda.'}
            </p>
          </div>

          {user
            ? (
              <Button asChild disabled={progress !== null}>
                <label className='cursor-pointer'>
                  <Upload className='size-4' />
                  Carregar save
                  {/* The game's save is a file named "main", with no extension. */}
                  <input type='file' onChange={handleFile} disabled={progress !== null} className='sr-only' />
                </label>
              </Button>
              )
            : (
              <Button variant='outline' disabled={isConnecting} onClick={() => game.userManager.signinRedirect()}>
                Conectar ao PokeHub
              </Button>
              )}
        </div>

        <p className='text-sm text-muted-foreground'>
          Envie o arquivo <code>main</code> do jogo: copie com o Checkpoint ou o JKSM no console, ou pegue na pasta de saves do Azahar.
          O PokeHub só lê o save, sem alterá-lo.
        </p>

        {result && <SyncResultSummary result={result} />}

        {result && result.leftGame.length > 0 && (
          <LeftGamePrompt result={result} canRedeliver={false} onResolved={() => setResult((current) => current && { ...current, leftGame: [] })} />
        )}
      </section>
    </GameConnectionContext>
  )
}
