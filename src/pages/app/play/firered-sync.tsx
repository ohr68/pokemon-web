import { useCallback, useEffect, useState, type RefObject } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Link2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import type { User } from 'oidc-client-ts'
import { Button } from '@/components/ui/button.tsx'
import { fireRedUserManager, getFireRedUser } from '@/lib/firered-auth.ts'
import { listBackups, redeliverLeftGame, removeLeftGame, syncFireRedSave, type SyncProgress, type SyncResult } from '@/lib/gen3/firered-sync.ts'
import { PokemonMini } from '@/components/pokemon/pokemon-mini.tsx'
import { waitForSave } from '@/lib/gen3/save-lock.ts'
import { Gen3SaveError } from '@/lib/gen3/save-reader.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'
import { saveBackupsQueryKey } from './save-backups.tsx'
import { deliveriesQueryKey } from './firered-transfer.tsx'
import { AutoSync } from './auto-sync.tsx'
import { SaveTools } from './save-tools.tsx'
import { settleTransfer } from './settle-transfer.ts'
import { SyncStatus, type SyncOutcome } from './sync-status.tsx'

export interface FireRedSyncProps {
  emulator: RefObject<GbaEmulatorHandle | null>
  isRunning: boolean
  // The game is open in another tab.
  isElsewhere: boolean
}

// Brings the Pokémon from the FireRed save into PokeHub, as the FireRed game.
export function FireRedSync ({ emulator, isRunning, isElsewhere }: FireRedSyncProps) {
  const [user, setUser] = useState<User | null>(null)
  const [progress, setProgress] = useState<SyncProgress | null>(null)
  const [result, setResult] = useState<SyncResult | null>(null)
  const [outcome, setOutcome] = useState<SyncOutcome | null>(null)
  const [isRemoving, setIsRemoving] = useState(false)
  const queryClient = useQueryClient()
  // Shared with the Backups tab: the status falls back on it until the first sync here.
  const backups = useQuery({ queryKey: saveBackupsQueryKey, queryFn: listBackups, enabled: user !== null })

  const refreshTransfers = useCallback(() => Promise.all([
    queryClient.invalidateQueries({ queryKey: deliveriesQueryKey }),
    queryClient.invalidateQueries({ queryKey: ['pokehub'] })
  ]), [queryClient])

  useEffect(() => {
    // Renewed with its refresh token if it expired since the last visit.
    getFireRedUser().then(setUser).catch(() => setUser(null))

    // Renewals and the sign-in callback on this page load a new user; a renewal that fails
    // (the PokeHub session ended) removes it, and the panel asks to connect again.
    const onUserLoaded = (u: User) => setUser(u)
    const onUserUnloaded = () => setUser(null)
    fireRedUserManager.events.addUserLoaded(onUserLoaded)
    fireRedUserManager.events.addUserUnloaded(onUserUnloaded)

    return () => {
      fireRedUserManager.events.removeUserLoaded(onUserLoaded)
      fireRedUserManager.events.removeUserUnloaded(onUserUnloaded)
    }
  }, [])

  async function handleSync () {
    if (!emulator.current) return

    // Started right away, inside the click, so the browser allows the game's sound.
    const started = emulator.current.start()

    setResult(null)
    setProgress({ done: 0, total: 0 })
    const release = await waitForSave()

    try {
      await started
      const save = await emulator.current.getSave()
      if (await settleTransfer(save)) await refreshTransfers()
      setResult(await syncFireRedSave(save, setProgress))
      setOutcome({ kind: 'synced', at: new Date() })
      await queryClient.invalidateQueries({ queryKey: saveBackupsQueryKey })
    } catch (error) {
      const message = error instanceof Gen3SaveError || error instanceof Error
        ? getProblem(error)?.detail ?? error.message
        : 'A sincronização falhou.'

      if (message.includes('no save')) {
        setOutcome({ kind: 'no-save', at: new Date() })
      } else {
        setOutcome({ kind: 'failed', at: new Date(), message })
        toast.error(message)
      }
    } finally {
      release()
      setProgress(null)
    }
  }

  // Same sync, from the timer: nothing is removed without the player confirming it here.
  const syncInBackground = useCallback(async (save: ArrayBuffer) => {
    setProgress({ done: 0, total: 0 })

    try {
      if (await settleTransfer(save)) await refreshTransfers()
      setResult(await syncFireRedSave(save, setProgress))
      await queryClient.invalidateQueries({ queryKey: saveBackupsQueryKey })
    } finally {
      setProgress(null)
    }
  }, [queryClient, refreshTransfers])

  // A transfer cut short last time (the page closed mid-way) is settled as soon as the game
  // runs, before the player can play on with a save PokeHub disagrees with.
  useEffect(() => {
    if (!user || !isRunning) return

    let cancelled = false

    async function settleOnStart () {
      const release = await waitForSave()
      try {
        if (cancelled || !emulator.current) return
        const save = await emulator.current.getSave()
        if (await settleTransfer(save)) await refreshTransfers()
      } catch {
        // No save yet, or offline: the next sync or transfer tries again.
      } finally {
        release()
      }
    }

    settleOnStart().catch(() => undefined)

    return () => { cancelled = true }
  }, [user, isRunning, emulator, refreshTransfers])

  // For an older save restored here: the Pokémon goes back in line to enter the game.
  async function handleRedeliver () {
    if (!result) return

    setIsRemoving(true)

    try {
      await redeliverLeftGame(result.leftGame.map((p) => p.id), result.presentCatchKeys)
      toast.success('Pronto: eles estão na fila para voltar ao jogo.')
      setResult({ ...result, leftGame: [] })
      await queryClient.invalidateQueries({ queryKey: deliveriesQueryKey })
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? 'Não foi possível colocá-los na fila.')
    } finally {
      setIsRemoving(false)
    }
  }

  async function handleRemove () {
    if (!result) return

    setIsRemoving(true)

    try {
      const removed = await removeLeftGame(result.presentCatchKeys)
      toast.success(`${removed} Pokémon removidos do PokeHub.`)
      setResult({ ...result, leftGame: [] })
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? 'Não foi possível removê-los.')
    } finally {
      setIsRemoving(false)
    }
  }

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

      {result && (
        <p className='text-sm'>
          {result.backup.isNew ? 'Backup novo feito.' : 'Save igual ao último backup.'}{' '}
          <strong>{result.badges}</strong>/8 insígnias.{' '}
          <strong>{result.found}</strong> Pokémon encontrados: <strong>{result.added}</strong> novos no PokeHub,{' '}
          {result.alreadySynced} já estavam lá{result.skipped > 0 ? `, ${result.skipped} ignorados (ovos ou ilegíveis)` : ''}.{' '}
          <Link to='/my-pokemon' className='underline underline-offset-4'>Ver em Meus Pokémons</Link>
          {!result.detailsSynced && <span className='block text-xs text-amber-600 dark:text-amber-400'>Os dados de batalha e as estatísticas não foram atualizados desta vez.</span>}
        </p>
      )}

      {result && result.leftGame.length > 0 && (
        <div className='flex flex-col gap-3 rounded-lg border border-amber-500/40 bg-amber-500/5 p-3'>
          <p className='text-sm'>
            <strong>{result.leftGame.length}</strong> Pokémon sincronizados antes não estão mais no seu save do FireRed
            (soltos, trocados no jogo, ou um save mais antigo foi restaurado). O que fazer com eles?
          </p>
          <div className='grid grid-cols-3 gap-2 sm:grid-cols-6'>
            {result.leftGame.map((p) => <PokemonMini key={p.id} {...p} />)}
          </div>
          <div className='flex flex-wrap gap-2'>
            <Button disabled={isRemoving} onClick={handleRedeliver}>Colocar de volta no jogo</Button>
            <Button variant='destructive' disabled={isRemoving} onClick={handleRemove}>Remover do PokeHub</Button>
            <Button variant='outline' disabled={isRemoving} onClick={() => setResult({ ...result, leftGame: [] })}>Manter</Button>
          </div>
        </div>
      )}

      {user && <SaveTools emulator={emulator} isRunning={isRunning} isElsewhere={isElsewhere} />}
    </section>
  )
}
