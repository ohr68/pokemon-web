import type { Trade } from '@/@types/pokehub.ts'
import { TradeCard } from './trade-card.tsx'

export function TradeSection ({ title, trades, empty }: { title: string, trades: Trade[], empty: string }) {
  return (
    <section className='flex flex-col gap-3'>
      <h2 className='font-semibold'>
        {title} {trades.length > 0 && <span className='text-muted-foreground'>({trades.length})</span>}
      </h2>
      {trades.length === 0
        ? <p className='text-sm text-muted-foreground'>{empty}</p>
        : (
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
            {trades.map((trade) => <TradeCard key={trade.id} trade={trade} />)}
          </div>
          )}
    </section>
  )
}
