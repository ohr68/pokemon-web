import { useQuery } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { fetchMe } from '@/api/pokehub/trainer.ts'
import { fetchMyTrades } from '@/api/pokehub/trades.ts'
import { PageLoading } from '@/components/page-loading.tsx'
import { Seo } from '@/components/seo.tsx'
import { NewTrade } from './new-trade.tsx'
import { TradeSection } from './trade-section.tsx'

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
