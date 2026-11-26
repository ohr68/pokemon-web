import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Gamepad2, Link2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { connectGame, type ConnectedGame } from '@/lib/game-connection.ts'
import { portSaveFileOf } from '@/lib/gen3/save-games.ts'
import { downloadBackup, listBackups, syncGameSave, type SyncProgress, type SyncResult } from '@/lib/gen3/save-sync.ts'
import { findUnsyncedConsoleBackup, markConsoleBackupSynced, readSyncedConsoleBackup } from '@/lib/gen7/console-backups.ts'
import { syncGen7Save } from '@/lib/gen7/save-sync.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { Button } from '@/components/ui/button.tsx'
import { GameConnectionContext } from './game-connection-context.ts'
import { LeftGamePrompt } from './left-game-prompt.tsx'
import { saveBackupsQueryKey } from './save-query-keys.ts'
import { SyncResultSummary } from './sync-result-summary.tsx'
import { useGameUser } from './use-game-user.ts'

// A 3DS game's save, uploaded by the player or sent by the PokeHub Sync app on a 3DS: the game
// runs elsewhere, so PokeHub reads the save it's given, signed in as that game, and never
// changes it. A GBA game's 3DS port sends its GBA save, read like the browser's GBA games.
export function Gen7SaveSync ({ game: details }: { game: ConnectedGame }) {
  const game = connectGame(details)
  const portSaveFile = portSaveFileOf(game.slug)
  const syncSave = portSaveFile ? syncGameSave : syncGen7Save
  const { user, isChecked } = useGameUser(game)
  const [isConnecting, setIsConnecting] = useState(false)
  const [progress, setProgress] = useState<SyncProgress | null>(null)
  const [result, setResult] = useState<SyncResult | null>(null)
  // Where the last synced save came from, when the 3DS app sent it.
  const [consoleBackupDate, setConsoleBackupDate] = useState<string | null>(null)
  const consoleBackupTried = useRef<string | null>(null)
  const queryClient = useQueryClient()
  const backups = useQuery({ queryKey: saveBackupsQueryKey(game), queryFn: () => listBackups(game), enabled: user !== null })

  // Connects by itself as the page opens, once per tab, like a GBA game's page.
  useEffect(() => {
    if (!isChecked || user || !game.canAutoConnect()) return

    setIsConnecting(true)
    game.autoConnect().catch(() => setIsConnecting(false))
  }, [isChecked, user, game])

  // Returns whether the sync went through.
  const sync = useCallback(async (load: () => Promise<ArrayBuffer>, fromConsoleOn: string | null) => {
    setResult(null)
    setConsoleBackupDate(fromConsoleOn)
    setProgress({ done: 0, total: 0 })

    try {
      setResult(await syncSave(game, await load(), setProgress))
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: saveBackupsQueryKey(game) }),
        queryClient.invalidateQueries({ queryKey: ['pokehub'] })
      ])
      return true
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? (error instanceof Error ? error.message : 'A sincronização falhou.'))
      return false
    } finally {
      setProgress(null)
    }
  }, [game, queryClient, syncSave])

  // A save the 3DS app sent since the last sync is synced as the page opens, or when the player
  // comes back to the tab (the backups are fetched again then). Each one is tried once per visit.
  useEffect(() => {
    if (!user || !backups.data || progress) return

    const userId = user.profile.sub
    const pending = findUnsyncedConsoleBackup(backups.data, readSyncedConsoleBackup(game.slug, userId))
    if (!pending || consoleBackupTried.current === pending.id) return

    consoleBackupTried.current = pending.id
    sync(() => downloadBackup(game, pending.id), pending.uploadedOnUtc)
      .then((synced) => { if (synced) markConsoleBackupSynced(game.slug, userId, pending.id) })
      .catch(() => undefined)
  }, [user, backups.data, progress, game, sync])

  async function handleFile (event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    await sync(() => file.arrayBuffer(), null)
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
                  ? `Sincronizando${consoleBackupDate ? ' o save do 3DS' : ''}... ${progress.done}/${progress.total} Pokémon`
                  : lastBackup ? `Último save enviado: ${new Date(lastBackup).toLocaleString()}.` : 'Nenhum save enviado ainda.'}
            </p>
          </div>

          {user
            ? (
              <Button asChild disabled={progress !== null}>
                <label className='cursor-pointer'>
                  <Upload className='size-4' />
                  Carregar save
                  {/* A 3DS game's save is a file named "main", with no extension. */}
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
          Mande o save pelo app PokeHub Sync no 3DS e ele é sincronizado aqui ao abrir esta página. Ou envie o arquivo{' '}
          <code>{portSaveFile ?? 'main'}</code>{' '}
          {portSaveFile
            ? 'do jogo, que fica no cartão SD do console.'
            : 'do jogo: copie com o Checkpoint ou o JKSM no console, ou pegue na pasta de saves do Azahar.'}
          {' '}O PokeHub só lê o save, sem alterá-lo.
        </p>

        {result && consoleBackupDate && (
          <p className='flex items-center gap-2 text-sm font-medium'>
            <Gamepad2 className='size-4 shrink-0 text-muted-foreground' />
            Save enviado pelo 3DS em {new Date(consoleBackupDate).toLocaleString()}.
          </p>
        )}

        {result && <SyncResultSummary result={result} isFromBackup={consoleBackupDate !== null} />}

        {result && result.leftGame.length > 0 && (
          <LeftGamePrompt result={result} canRedeliver={false} onResolved={() => setResult((current) => current && { ...current, leftGame: [] })} />
        )}
      </section>
    </GameConnectionContext>
  )
}
