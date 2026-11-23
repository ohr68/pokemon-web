import { useEffect, useRef, useState, type ChangeEvent, type RefObject } from 'react'
import { Timer } from 'lucide-react'
import { holdSave, isSaveBusy } from '@/lib/gen3/save-lock.ts'
import { findLatestSlot } from '@/lib/gen3/save-reader.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'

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
}

type Outcome =
  | { kind: 'synced', at: Date }
  | { kind: 'no-save', at: Date }
  | { kind: 'failed', at: Date, message: string }

// Syncs shortly after each in-game save, while the game is open.
export function AutoSync ({ emulator, userId, isRunning, onSync }: AutoSyncProps) {
  const storageKey = `firered.autoSync.${userId}`
  const [isOn, setIsOn] = useState(() => readChoice(storageKey))
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const lastSynced = useRef<ArrayBuffer | null>(null)
  const sync = useRef(onSync)

  useEffect(() => { sync.current = onSync }, [onSync])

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
          if (!cancelled) setOutcome({ kind: 'no-save', at: new Date() })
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
        if (!cancelled) setOutcome({ kind: 'synced', at: new Date() })
      } catch (error) {
        if (cancelled) return

        // On by default, so a brand-new game gets here: the next save is noticed by itself.
        if (error instanceof Error && error.message.includes('no save')) {
          setOutcome({ kind: 'no-save', at: new Date() })
          return
        }

        setOutcome({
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
    setOutcome(null)

    try {
      localStorage.setItem(storageKey, next ? 'on' : 'off')
    } catch {
      // Without storage it still works until the page closes.
    }
  }

  return (
    <div className='flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm'>
      <label className='flex items-center gap-2 font-medium'>
        <input type='checkbox' checked={isOn} onChange={handleChange} className='size-4 accent-primary' />
        <Timer className='size-4' /> Sincronizar sozinho
      </label>

      {isOn && <span className='text-xs text-muted-foreground'>{describe(isRunning, outcome)}</span>}
    </div>
  )
}

function describe (isRunning: boolean, outcome: Outcome | null) {
  if (!isRunning) return 'Só roda com o jogo aberto.'
  if (!outcome) return 'Sincroniza em até 20 segundos depois de você salvar no jogo.'

  const time = outcome.at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  if (outcome.kind === 'synced') return `Sincronizado às ${time}.`
  if (outcome.kind === 'no-save') return 'Este navegador ainda não tem um save do jogo.'
  return `Falhou às ${time}: ${outcome.message}`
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
