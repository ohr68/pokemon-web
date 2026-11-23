import { useEffect, useState, type RefObject } from 'react'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'

const REFRESH_MS = 30_000

// What a restart would cost: it goes back to the last in-game save. The running game's memory
// can't be compared with the save from here, so this says how long ago the save was.
export function lastSaveWarning (lastSaveAt: Date | null, now: Date) {
  if (!lastSaveAt) return null

  const minutes = Math.floor((now.getTime() - lastSaveAt.getTime()) / 60_000)

  return minutes < 1
    ? { isRisky: false, text: 'O jogo reinicia a partir do último save, feito há menos de 1 minuto.' }
    : { isRisky: true, text: `O jogo reinicia a partir do último save, feito há ${minutes} min. O que você fez depois disso se perde.` }
}

/** When the running game last matched its save: when it started, or its latest save. */
export function useLastSave (emulator: RefObject<GbaEmulatorHandle | null>, isRunning: boolean) {
  const [lastSaveAt, setLastSaveAt] = useState<Date | null>(null)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const game = emulator.current
    if (!isRunning || !game) return

    const mark = () => {
      const at = new Date()
      setLastSaveAt(at)
      setNow(at)
    }

    const first = setTimeout(mark, 0)
    const stopListening = game.onSaveChanged(mark)
    const refresh = setInterval(() => setNow(new Date()), REFRESH_MS)

    return () => {
      clearTimeout(first)
      clearInterval(refresh)
      stopListening()
      setLastSaveAt(null)
    }
  }, [emulator, isRunning])

  return lastSaveWarning(lastSaveAt, now)
}
