import { useEffect, useRef } from 'react'
import { animate, useReducedMotion } from 'motion/react'
import type { TrainerLevel } from '@/api/pokehub/progression.ts'
import { cn } from '@/lib/utils.ts'

export interface XpBarProps {
  level?: TrainerLevel
  className?: string
}

function percentOf (level?: TrainerLevel) {
  const share = !level ? 0 : level.xpForNextLevel === null ? 1 : level.xpIntoLevel / level.xpForNextLevel

  return Math.round(Math.min(share, 1) * 100)
}

// How far the trainer is into their level; full at the maximum level. It fills up when XP
// arrives, and on a level-up it completes, restarts and fills to the new progress.
export function XpBar ({ level, className }: XpBarProps) {
  const fill = useRef<HTMLSpanElement>(null)
  const shownLevel = useRef(level?.level)
  const reduceMotion = useReducedMotion()
  const percent = percentOf(level)

  useEffect(() => {
    const element = fill.current
    if (!element || !level) return

    const leveledUp = shownLevel.current !== undefined && level.level > shownLevel.current
    shownLevel.current = level.level

    if (reduceMotion) {
      element.style.width = `${percent}%`
      return
    }

    const controls = leveledUp
      ? animate([
        [element, { width: '100%' }, { duration: 0.45, ease: 'easeOut' }],
        [element, { width: '0%' }, { duration: 0 }],
        [element, { width: `${percent}%` }, { duration: 0.6, ease: 'easeOut' }]
      ])
      : animate(element, { width: `${percent}%` }, { duration: 0.7, ease: 'easeOut' })

    return () => controls.stop()
  }, [level, percent, reduceMotion])

  return (
    <span
      role='progressbar'
      aria-label='Progresso de XP'
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className={cn('block h-1.5 w-full overflow-hidden rounded-full bg-muted', className)}
    >
      <span ref={fill} className='block h-full rounded-full bg-primary' style={{ width: `${percent}%` }} />
    </span>
  )
}
