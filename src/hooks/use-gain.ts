import { useEffect, useRef, useState } from 'react'

export interface Gain {
  id: number
  amount: number
}

const SHOWN_MS = 1_800

// The latest increase of a value while it's on screen, for a moment. The first value isn't a
// gain, and neither is a decrease such as spending coins.
export function useGain (value: number | undefined) {
  const previous = useRef(value)
  const nextId = useRef(1)
  const [gain, setGain] = useState<Gain | null>(null)

  useEffect(() => {
    const before = previous.current
    previous.current = value

    if (value === undefined || before === undefined || value <= before) return

    const id = nextId.current++
    const show = setTimeout(() => setGain({ id, amount: value - before }), 0)
    const hide = setTimeout(() => setGain((current) => (current?.id === id ? null : current)), SHOWN_MS)

    return () => {
      clearTimeout(show)
      clearTimeout(hide)
    }
  }, [value])

  return gain
}
