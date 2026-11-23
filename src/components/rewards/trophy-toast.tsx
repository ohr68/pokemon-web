import { motion } from 'motion/react'
import { Trophy as TrophyIcon, X } from 'lucide-react'
import type { Trophy, TrophyTier } from '@/api/pokehub/progression.ts'
import { trophyPlace } from '@/lib/trophy-groups.ts'
import { cn } from '@/lib/utils.ts'

const TIERS: Record<TrophyTier, { label: string, icon: string, ring: string }> = {
  bronze: { label: 'Bronze', icon: 'text-amber-600', ring: 'bg-amber-600/15 ring-amber-600/50' },
  silver: { label: 'Prata', icon: 'text-slate-300', ring: 'bg-slate-300/15 ring-slate-300/50' },
  gold: { label: 'Ouro', icon: 'text-yellow-400', ring: 'bg-yellow-400/15 ring-yellow-400/50' }
}

export interface TrophyToastProps {
  trophy: Trophy
  onClose: () => void
}

export function TrophyToast ({ trophy, onClose }: TrophyToastProps) {
  const tier = TIERS[trophy.tier]
  const place = trophyPlace(trophy)

  return (
    <div role='status' className='relative flex w-[min(22rem,calc(100vw-2rem))] items-center gap-3 overflow-hidden rounded-xl border bg-card p-3 pr-8 text-card-foreground shadow-xl'>
      <motion.span
        initial={{ scale: 0.3, rotate: -25 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 12 }}
        className={cn('flex size-12 shrink-0 items-center justify-center rounded-full ring-2', tier.ring)}
      >
        <TrophyIcon className={cn('size-6', tier.icon)} />
      </motion.span>

      <span className='flex min-w-0 flex-col'>
        <span className={cn('text-[0.65rem] font-semibold uppercase tracking-wider', tier.icon)}>
          Troféu desbloqueado · {tier.label}
        </span>
        <span className='truncate font-semibold'>{trophy.name}</span>
        {place && <span className='truncate text-xs font-medium text-primary'>{place}</span>}
        <span className='line-clamp-2 text-xs text-muted-foreground'>{trophy.description}</span>
      </span>

      <button type='button' aria-label='Fechar' onClick={onClose} className='absolute right-2 top-2 text-muted-foreground hover:text-foreground'>
        <X className='size-4' />
      </button>
    </div>
  )
}
