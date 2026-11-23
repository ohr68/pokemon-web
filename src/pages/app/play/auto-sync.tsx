import { useEffect, useRef, useState, type ChangeEvent, type RefObject } from 'react'
import { holdSave, isSaveBusy } from '@/lib/gen3/save-lock.ts'
import { findLatestSlot } from '@/lib/gen3/save-reader.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'
import type { SyncOutcome } from './sync-status.tsx'

// The game writes its save in several steps, so a change only counts once it holds still.
const SETTLE_MS = 3_000
// Each read rewrites the save to browser storage, so retries stay few.
const BUSY_RETRY_MS = 5_000
const FAILURE_RETRY_MS = 60_000

export interface AutoSyncProps {
  emulator: RefObject<GbaEmulatorHandle | null>
  // Each account keeps its own choice in this browser.
  userId: string
  isRunning: boolean
  onSync: (save: ArrayBuffer) => Promise<void>
  // The panel shows this, together with the player's own syncs.
  onOutcome: (outcome: SyncOutcome) => void
}

// Syncs shortly after each in-game save, while the game is open.
export function AutoSync ({ emulator, userId, isRunning, onSync, onOutcome }: AutoSyncProps) {
  const storageKey = `firered.autoSync.${userId}`
  const [isOn, setIsOn] = useState(() => readChoice(storageKey))
  const lastSynced = useRef<ArrayBuffer | null>(null)
  const sync = useRef(onSync)
  const report = useRef(onOutcome)

  useEffect(() => { sync.current = onSync }, [onSync])
  useEffect(() => { report.current = onOutcome }, [onOutcome])

  useEffect(() => {
    const game = emulator.current
    if (!isOn || !isRunning || !game) return

    let cancelled = false
    let isChecking = false
    let checkAgain = false
    let retry: ReturnType<typeof setTimeout> | undefined

    const retryIn = (ms: number) => {
      clearTimeout(retry)
      retry = setTimeout(() => { check().catch(() => undefined) }, ms)
    }

    async function attempt () {
      if (isSaveBusy()) {
        retryIn(BUSY_RETRY_MS)
        return
      }

      try {
        const save = await game!.getSave()

        // A game never saved in this browser: nothing to sync, and not an error.
        if (!findLatestSlot(save)) {
          if (!cancelled) report.current({ kind: 'no-save', at: new Date() })
          return
        }

        if (lastSynced.current && sameBytes(save, lastSynced.current)) return

        await new Promise((resolve) => setTimeout(resolve, SETTLE_MS))
        if (cancelled) return

        if (isSaveBusy()) {
          retryIn(BUSY_RETRY_MS)
          return
        }

        // Held before reading again, so a transfer can't start between this read and the sync
        // and leave it reporting the save from before the transfer.
        const release = holdSave()
        let settled: ArrayBuffer
        try {
          settled = await game!.getSave()

          if (!sameBytes(save, settled)) {
            retryIn(BUSY_RETRY_MS)
            return
          }

          await sync.current(settled)
        } finally {
          release()
        }

        lastSynced.current = settled
        if (!cancelled) report.current({ kind: 'synced', at: new Date() })
      } catch (error) {
        if (cancelled) return

        // On by default, so a brand-new game gets here: the next save is noticed by itself.
        if (error instanceof Error && error.message.includes('no save')) {
          report.current({ kind: 'no-save', at: new Date() })
          return
        }

        report.current({
          kind: 'failed',
          at: new Date(),
          message: getProblem(error)?.detail ?? (error instanceof Error ? error.message : 'erro desconhecido')
        })
        retryIn(FAILURE_RETRY_MS)
      }
    }

    // One at a time; a save noticed during a check gets a check of its own right after.
    async function check () {
      if (isChecking) {
        checkAgain = true
        return
      }

      isChecking = true
      try {
        do {
          checkAgain = false
          if (!cancelled) await attempt()
        } while (checkAgain)
      } finally {
        isChecking = false
      }
    }

    const stopListening = game.onSaveChanged(() => { check().catch(() => undefined) })
    check().catch(() => undefined)

    return () => {
      cancelled = true
      clearTimeout(retry)
      stopListening()
    }
  }, [isOn, isRunning, emulator])

  function handleChange (event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.checked
    setIsOn(next)

    try {
      localStorage.setItem(storageKey, next ? 'on' : 'off')
    } catch {
      // Without storage it still works until the page closes.
    }
  }

  return (
    <label
      title='Sincroniza em até 20 segundos depois de você salvar no jogo, enquanto ele estiver aberto.'
      className='flex w-fit items-center gap-2 text-sm'
    >
      <input type='checkbox' checked={isOn} onChange={handleChange} className='size-4 accent-primary' />
      Sincronizar sozinho ao salvar no jogo
    </label>
  )
}

// On unless the player turned it off.
function readChoice (key: string) {
  try {
    return localStorage.getItem(key) !== 'off'
  } catch {
    return true
  }
}

function sameBytes (a: ArrayBuffer, b: ArrayBuffer) {
  if (a.byteLength !== b.byteLength) return false

  const left = new Uint8Array(a)
  const right = new Uint8Array(b)
  for (let i = 0; i < left.length; i++) {
    if (left[i] !== right[i]) return false
  }

  return true
}
