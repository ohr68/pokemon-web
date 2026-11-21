import { Coins } from 'lucide-react'
import { cn } from '@/lib/utils.ts'

// A coin amount with the coin icon, used across the shop and wallet.
export function CoinAmount ({ amount, className }: { amount: number, className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 font-semibold tabular-nums text-amber-500', className)}>
      <Coins className='size-[1em]' />
      {amount.toLocaleString()}
    </span>
  )
}
