import { Link } from 'react-router-dom'
import type { CoinReason } from '@/api/pokehub/economy.ts'
import { Button } from '@/components/ui/button.tsx'
import { AnimatedCoinAmount } from '@/components/rewards/animated-coin-amount.tsx'
import { useWallet } from '@/hooks/use-wallet.ts'
import { cn } from '@/lib/utils.ts'

const REASONS: Record<CoinReason, string> = {
  caught_shiny: 'Capturou um shiny',
  caught_rare: 'Capturou um Pokémon raro',
  earned_badge: 'Conquistou uma insígnia',
  earned_trophy: 'Conquistou um troféu',
  leveled_up: 'Subiu de nível',
  purchase: 'Compra na loja',
  refund: 'Estorno de compra'
}

// The trainer's coins and what they last earned or spent.
export function WalletCard () {
  const { data } = useWallet()

  if (!data) return null

  return (
    <section className='flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:gap-6'>
      <div className='flex flex-col gap-2 sm:w-64 sm:shrink-0'>
        <span className='text-xs font-semibold uppercase tracking-wider text-muted-foreground'>Moedas</span>
        <AnimatedCoinAmount amount={data.balance} className='text-3xl' />
        <Button asChild variant='outline' size='sm' className='self-start'>
          <Link to='/shop'>Ir à loja</Link>
        </Button>
      </div>
      <ul className='flex min-w-0 flex-1 flex-col gap-1 border-t pt-3 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0'>
        {data.recent.length === 0 && (
          <li className='text-sm text-muted-foreground'>Capture shinies e lendários, conquiste insígnias e troféus e suba de nível para ganhar moedas.</li>
        )}
        {data.recent.slice(0, 4).map((entry, index) => (
          <li key={`${entry.occurredOnUtc}-${index}`} className='flex items-center gap-2 text-sm'>
            <span className='flex-1 truncate'>{REASONS[entry.reason] ?? entry.reason}</span>
            <span className={cn('font-semibold tabular-nums', entry.amount > 0 ? 'text-amber-500' : 'text-muted-foreground')}>
              {entry.amount > 0 ? '+' : ''}{entry.amount}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
