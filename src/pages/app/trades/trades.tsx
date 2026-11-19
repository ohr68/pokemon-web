import { useQuery } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import type { Trade } from '@/@types/pokehub.ts'
import { fetchMe } from '@/api/pokehub/trainer.ts'
import { fetchMyTrades } from '@/api/pokehub/trades.ts'
import { PageLoading } from '@/components/page-loading.tsx'
import { Seo } from '@/components/seo.tsx'
import { Button } from '@/components/ui/button.tsx'
import { signIn } from '@/lib/auth.ts'
import { NewTrade } from './new-trade.tsx'
import { TradeCard } from './trade-card.tsx'

export function Trades () {
  const auth = useAuth()

  const trainer = useQuery({
    queryKey: ['pokehub', 'me', 'trainer'],
    queryFn: fetchMe,
    enabled: auth.isAuthenticated,
    retry: false
  })

  const trades = useQuery({
    queryKey: ['pokehub', 'trades'],
    queryFn: fetchMyTrades,
    enabled: auth.isAuthenticated,
    // Offers can arrive at any time; refresh while the page is open.
    refetchInterval: 15_000
  })

  if (auth.isLoading || (auth.isAuthenticated && (trainer.isLoading || trades.isLoading))) {
    return <PageLoading />
  }

  if (!auth.isAuthenticated) {
    return (
      <div className='mx-auto flex max-w-md flex-col items-center gap-4 rounded-xl border p-8 text-center'>
        <h1 className='text-xl font-semibold'>Trocas</h1>
        <p className='text-sm text-muted-foreground'>Sign in to trade Pokémon with your friends.</p>
        <Button onClick={() => signIn({ returnTo: '/trades' })}>Sign in</Button>
      </div>
    )
  }

  if (!trainer.data) {
    return (
      <p className='mx-auto max-w-md rounded-xl border p-6 text-center text-muted-foreground'>
        Choose your starter on Meus Pokémons before trading.
      </p>
    )
  }

  const all = trades.data ?? []
  const incoming = all.filter((t) => t.status === 'Pending' && t.direction === 'Incoming')
  const outgoing = all.filter((t) => t.status === 'Pending' && t.direction === 'Outgoing')
  const history = all.filter((t) => t.status !== 'Pending')

  return (
    <>
      <Seo title='Trocas' description='Trade Pokémon with other trainers' name='pokemon.app' type='user' />

      <div className='mx-auto flex w-full max-w-6xl flex-col gap-6'>
        <h1 className='text-2xl font-semibold'>Trocas</h1>

        <NewTrade myTrainerId={trainer.data.id} />

        <TradeSection title='Offers for you' trades={incoming} empty='No offers waiting for you.' />
        <TradeSection title='Your offers' trades={outgoing} empty="You haven't sent any offers." />
        <TradeSection title='History' trades={history} empty='No finished trades yet.' />
      </div>
    </>
  )
}

function TradeSection ({ title, trades, empty }: { title: string, trades: Trade[], empty: string }) {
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
