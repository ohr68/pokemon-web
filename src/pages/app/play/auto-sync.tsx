import { useEffect, useRef, useState, type ChangeEvent, type RefObject } from 'react'
import { Timer } from 'lucide-react'
import { holdSave, isSaveBusy } from '@/lib/gen3/save-lock.ts'
import { findLatestSlot } from '@/lib/gen3/save-reader.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'

const INTERVALS = [0, 5, 15, 30, 60]

// The game writes its save in several steps, so a change only counts once it holds still.
const SETTLE_MS = 3_000

export interface AutoSyncProps {
  emulator: RefObject<GbaEmulatorHandle | null>
  // Each account keeps its own interval in this browser.
  userId: string
  isRunning: boolean
  onSync: (save: ArrayBuffer) => Promise<void>
}

type Outcome =
  | { kind: 'synced', at: Date }
  | { kind: 'unchanged', at: Date }
  | { kind: 'no-save', at: Date }
  | { kind: 'failed', at: Date, message: string }

// Syncs on an interval while the game is open, only when the in-game save has changed.
export function AutoSync ({ emulator, userId, isRunning, onSync }: AutoSyncProps) {
  const storageKey = `firered.autoSyncMinutes.${userId}`
  const [minutes, setMinutes] = useState(() => readInterval(storageKey))
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const lastSynced = useRef<ArrayBuffer | null>(null)
  const sync = useRef(onSync)

  useEffect(() => { sync.current = onSync }, [onSync])

  useEffect(() => {
    if (minutes === 0 || !isRunning) return

    let cancelled = false

    async function tick () {
      if (isSaveBusy() || !emulator.current) return

      try {
        const save = await emulator.current.getSave()

        // A game never saved in this browser: nothing to sync, and not an error.
        if (!findLatestSlot(save)) {
          if (!cancelled) setOutcome({ kind: 'no-save', at: new Date() })
          return
        }

        if (lastSynced.current && sameBytes(save, lastSynced.current)) {
          if (!cancelled) setOutcome({ kind: 'unchanged', at: new Date() })
          return
        }

        await new Promise((resolve) => setTimeout(resolve, SETTLE_MS))
        if (cancelled || isSaveBusy() || !emulator.current) return

        // Held before reading again, so a transfer can't start between this read and the sync
        // and leave it reporting the save from before the transfer.
        const release = holdSave()
        let settled: ArrayBuffer
        try {
          settled = await emulator.current.getSave()
          if (!sameBytes(save, settled)) return

          await sync.current(settled)
        } finally {
          release()
        }

        lastSynced.current = settled
        if (!cancelled) setOutcome({ kind: 'synced', at: new Date() })
      } catch (error) {
        if (!cancelled) {
          setOutcome({
            kind: 'failed',
            at: new Date(),
            message: getProblem(error)?.detail ?? (error instanceof Error ? error.message : 'erro desconhecido')
          })
        }
      }
    }

    const timer = setInterval(tick, minutes * 60_000)

    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [minutes, isRunning, emulator])

  function handleChange (event: ChangeEvent<HTMLSelectElement>) {
    const next = Number(event.target.value)
    setMinutes(next)
    setOutcome(null)

    try {
      localStorage.setItem(storageKey, String(next))
    } catch {
      // Without storage it still works until the page closes.
    }
  }

  return (
    <div className='flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm'>
      <label className='flex items-center gap-2 font-medium'>
        <Timer className='size-4' /> Sincronizar sozinho
        <select
          value={minutes}
          onChange={handleChange}
          className='rounded-md border border-input bg-background px-2 py-1 text-sm font-normal'
        >
          {INTERVALS.map((value) => (
            <option key={value} value={value}>{value === 0 ? 'Desligado' : `A cada ${value} min`}</option>
          ))}
        </select>
      </label>

      {minutes > 0 && <span className='text-xs text-muted-foreground'>{describe(isRunning, outcome)}</span>}
    </div>
  )
}

function describe (isRunning: boolean, outcome: Outcome | null) {
  if (!isRunning) return 'Só roda com o jogo aberto.'
  if (!outcome) return 'Usa o último save feito dentro do jogo.'

  const time = outcome.at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  if (outcome.kind === 'synced') return `Sincronizado às ${time}.`
  if (outcome.kind === 'unchanged') return `Sem save novo às ${time}.`
  if (outcome.kind === 'no-save') return 'Este navegador ainda não tem um save do jogo.'
  return `Falhou às ${time}: ${outcome.message}`
}

function readInterval (key: string) {
  try {
    const value = Number(localStorage.getItem(key))
    return INTERVALS.includes(value) ? value : 0
  } catch {
    return 0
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
