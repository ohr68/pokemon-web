import { Coins } from 'lucide-react'
import { cn } from '@/lib/utils.ts'

export interface CoinAmountProps {
  amount: number
  compact?: boolean
  className?: string
}

// A coin amount with the coin icon, used across the shop and wallet.
export function CoinAmount ({ amount, compact = false, className }: CoinAmountProps) {
  // Tight spaces show 12.3K from five digits up; the exact amount stays in the tooltip.
  const text = compact && amount >= 10_000
    ? amount.toLocaleString(undefined, { notation: 'compact', maximumFractionDigits: 1 })
    : amount.toLocaleString()

  return (
    <span title={compact ? amount.toLocaleString() : undefined} className={cn('inline-flex shrink-0 items-center gap-1 font-semibold tabular-nums text-amber-500', className)}>
      <Coins className='size-[1em]' />
      {text}
    </span>
  )
}
