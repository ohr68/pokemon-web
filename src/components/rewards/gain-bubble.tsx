import { AnimatePresence, motion } from 'motion/react'
import type { Gain } from '@/hooks/use-gain.ts'
import { cn } from '@/lib/utils.ts'

export interface GainBubbleProps {
  gain: Gain | null
  suffix?: string
  className?: string
}

// A small "+10 XP" that rises from what just grew and fades away.
export function GainBubble ({ gain, suffix = '', className }: GainBubbleProps) {
  return (
    <AnimatePresence>
      {gain && (
        <motion.span
          key={gain.id}
          aria-hidden
          initial={{ opacity: 0, y: 8, x: '-50%', scale: 0.7 }}
          animate={{ opacity: 1, y: 0, x: '-50%', scale: 1 }}
          exit={{ opacity: 0, y: -8, x: '-50%' }}
          transition={{ type: 'spring', stiffness: 420, damping: 22 }}
          className={cn('pointer-events-none absolute left-1/2 top-full z-50 mt-1.5 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[0.65rem] font-bold shadow-md', className)}
        >
          +{gain.amount.toLocaleString()}{suffix}
        </motion.span>
      )}
    </AnimatePresence>
  )
}
