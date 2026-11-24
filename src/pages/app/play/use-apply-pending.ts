import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { isSaveBusy, waitForSave } from '@/lib/gen3/save-lock.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { applyPending, type AppliedPending } from './apply-pending.ts'
import { useGameConnection } from './game-connection-context.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'
import { awaitingItemsKey, deliveriesQueryKey, saveBackupsQueryKey } from './save-query-keys.ts'

// Applying at the title screen costs nothing. Later than this the player may be playing.
const ON_OPEN_WINDOW_MS = 10_000

// Applies what's waiting for the game: by itself when the game opens, or when the player asks.
export function useApplyPending (emulator: RefObject<GbaEmulatorHandle | null>, isRunning: boolean) {
  const queryClient = useQueryClient()
  const game = useGameConnection()
  const [applied, setApplied] = useState<AppliedPending | null>(null)
  const [isApplying, setIsApplying] = useState(false)
  // Only a game that starts while this panel is here is at its title screen.
  const wasRunning = useRef(isRunning)

  const apply = useCallback(async (deadline?: number) => {
    const running = emulator.current
    if (!running) return

    setIsApplying(true)
    const release = await waitForSave()

    try {
      const result = await applyPending(game, running, deadline)

      if (result.delivery || result.items) setApplied(result)
      if (result.restarted) toast.success(describeApplied(result))
      if (!result.backedUp) toast.warning('A entrega deu certo, mas o backup do save novo falhou. Ele vai no próximo sync.')
    } catch (error) {
      // A game with no save yet has nowhere to put them: they keep waiting, without an error.
      const message = getProblem(error)?.detail ?? (error instanceof Error ? error.message : 'Não foi possível aplicar.')
      if (deadline === undefined || !/no save|No valid save/i.test(message)) toast.error(message)
    } finally {
      release()
      setIsApplying(false)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: deliveriesQueryKey(game) }),
        queryClient.invalidateQueries({ queryKey: awaitingItemsKey(game) }),
        queryClient.invalidateQueries({ queryKey: saveBackupsQueryKey(game) }),
        queryClient.invalidateQueries({ queryKey: ['pokehub'] })
      ])
    }
  }, [game, emulator, queryClient])

  useEffect(() => {
    const justStarted = isRunning && !wasRunning.current
    wasRunning.current = isRunning

    // Something the player asked for (a restore, a sync) started the game: that goes first.
    if (!justStarted || isSaveBusy()) return

    apply(Date.now() + ON_OPEN_WINDOW_MS).catch(() => undefined)
  }, [isRunning, apply])

  return { applied, setApplied, isApplying, apply }
}

function describeApplied ({ delivery, items }: AppliedPending) {
  const pokemon = delivery?.delivered.length ?? 0
  const bag = items?.added.length ?? 0
  const parts = [
    pokemon > 0 ? `${pokemon} Pokémon no PC` : '',
    bag > 0 ? `${bag} ${bag === 1 ? 'compra' : 'compras'} na mochila` : ''
  ]

  return `${parts.filter(Boolean).join(' e ')}. O jogo reiniciou.`
}
