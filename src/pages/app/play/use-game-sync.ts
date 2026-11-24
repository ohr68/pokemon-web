import { useCallback, useEffect, useState, type RefObject } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { User } from 'oidc-client-ts'
import type { GameConnection } from '@/lib/game-connection.ts'
import { waitForSave } from '@/lib/gen3/save-lock.ts'
import { Gen3SaveError } from '@/lib/gen3/save-reader.ts'
import { syncGameSave, type SyncProgress, type SyncResult } from '@/lib/gen3/save-sync.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'
import { deliveriesQueryKey, saveBackupsQueryKey } from './save-query-keys.ts'
import { settleTransfer } from './settle-transfer.ts'
import type { SyncOutcome } from './sync-status.tsx'

export function useGameSync (game: GameConnection, emulator: RefObject<GbaEmulatorHandle | null>, user: User | null, isRunning: boolean) {
  const [progress, setProgress] = useState<SyncProgress | null>(null)
  const [result, setResult] = useState<SyncResult | null>(null)
  const [outcome, setOutcome] = useState<SyncOutcome | null>(null)
  const queryClient = useQueryClient()

  const refreshTransfers = useCallback(() => Promise.all([
    queryClient.invalidateQueries({ queryKey: deliveriesQueryKey(game) }),
    queryClient.invalidateQueries({ queryKey: ['pokehub'] })
  ]), [game, queryClient])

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
      if (await settleTransfer(game, save)) await refreshTransfers()
      setResult(await syncGameSave(game, save, setProgress))
      setOutcome({ kind: 'synced', at: new Date() })
      await queryClient.invalidateQueries({ queryKey: saveBackupsQueryKey(game) })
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
      if (await settleTransfer(game, save)) await refreshTransfers()
      setResult(await syncGameSave(game, save, setProgress))
      await queryClient.invalidateQueries({ queryKey: saveBackupsQueryKey(game) })
    } finally {
      setProgress(null)
    }
  }, [game, queryClient, refreshTransfers])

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
        if (await settleTransfer(game, save)) await refreshTransfers()
      } catch {
        // No save yet, or offline: the next sync or transfer tries again.
      } finally {
        release()
      }
    }

    settleOnStart().catch(() => undefined)

    return () => { cancelled = true }
  }, [game, user, isRunning, emulator, refreshTransfers])

  const clearLeftGame = useCallback(() => {
    setResult((current) => current && { ...current, leftGame: [] })
  }, [])

  return { progress, result, outcome, setOutcome, handleSync, syncInBackground, clearLeftGame }
}
