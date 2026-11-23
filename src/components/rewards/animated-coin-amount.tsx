import { useEffect, useRef, useState } from 'react'
import { animate, motion, useReducedMotion } from 'motion/react'
import { CoinAmount } from '@/components/coin-amount.tsx'
import { useGain } from '@/hooks/use-gain.ts'
import { GainBubble } from './gain-bubble.tsx'

export interface AnimatedCoinAmountProps {
  amount: number
  compact?: boolean
  className?: string
}

// A coin balance that counts up to its new value, pops, and shows what was earned.
export function AnimatedCoinAmount ({ amount, compact, className }: AnimatedCoinAmountProps) {
  const gain = useGain(amount)
  const reduceMotion = useReducedMotion()
  const [shown, setShown] = useState(amount)
  const current = useRef(amount)

  useEffect(() => {
    const controls = animate(current.current, amount, {
      duration: reduceMotion ? 0 : 0.8,
      ease: 'easeOut',
      onUpdate: (value) => {
        current.current = value
        setShown(Math.round(value))
      }
    })

    return () => controls.stop()
  }, [amount, reduceMotion])

  return (
    <span className='relative inline-flex shrink-0'>
      <motion.span
        key={gain?.id ?? 'idle'}
        initial={gain && !reduceMotion ? { scale: 1.35 } : false}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 14 }}
        className='inline-flex'
      >
        <CoinAmount amount={shown} compact={compact} className={className} />
      </motion.span>
      <GainBubble gain={gain} className='bg-amber-500 text-black' />
    </span>
  )
}
