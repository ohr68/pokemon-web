import { useQuery } from '@tanstack/react-query'
import { ShoppingBag } from 'lucide-react'
import { Seo } from '@/components/seo.tsx'
import { PageLoading } from '@/components/page-loading.tsx'
import { CoinAmount } from '@/components/coin-amount.tsx'
import { fetchItemOffers, fetchShop } from '@/api/pokehub/economy.ts'
import { fetchGames } from '@/api/pokehub/games.ts'
import { hasSaveSupport } from '@/lib/gen3/save-games.ts'
import { useWallet } from '@/hooks/use-wallet.ts'
import { ShopItemCard } from './shop-item-card.tsx'
import { ShopOfferCard } from './shop-offer-card.tsx'

// Pokémon for sale with coins. What's bought goes to the trainer's hub, from where it can
// be moved into a game.
export function Shop () {
  const offers = useQuery({ queryKey: ['pokehub', 'shop'], queryFn: fetchShop })
  const items = useQuery({ queryKey: ['pokehub', 'shop', 'items'], queryFn: fetchItemOffers })
  const games = useQuery({ queryKey: ['pokehub', 'games'], queryFn: fetchGames })
  const wallet = useWallet()
  // Items go into a game's bag, so only games whose save PokeHub writes can take them.
  const bagGames = (games.data ?? []).filter((game) => game.hasRom && hasSaveSupport(game.slug))

  if (offers.isLoading || items.isLoading) return <PageLoading />

  return (
    <>
      <Seo title='Loja' description='Troque suas moedas por Pokémon' name='pokemon.app' type='user' />

      <div className='mx-auto flex w-full max-w-6xl flex-col gap-6'>
        <div className='flex flex-wrap items-end justify-between gap-3'>
          <div className='flex flex-col gap-1'>
            <h1 className='text-3xl font-bold tracking-tight'>Loja</h1>
            <p className='text-sm text-muted-foreground'>
              Os Pokémon comprados vão para o seu hub; de lá você pode levá-los para um jogo.
            </p>
          </div>
          {wallet.data && (
            <span className='flex items-center gap-2 rounded-full border px-4 py-2 text-sm'>
              Seu saldo <CoinAmount amount={wallet.data.balance} />
            </span>
          )}
        </div>

        {offers.data?.length === 0 && items.data?.length === 0 && (
          <div className='flex flex-col items-center gap-3 rounded-2xl border p-10 text-center text-muted-foreground'>
            <ShoppingBag className='size-10' />
            Nada à venda no momento. Volte depois!
          </div>
        )}

        {(offers.data?.length ?? 0) > 0 && (
          <section className='flex flex-col gap-3'>
            <h2 className='text-xl font-semibold'>Pokémon</h2>
            <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
              {offers.data?.map((offer) => (
                <ShopOfferCard key={offer.id} offer={offer} balance={wallet.data?.balance ?? 0} />
              ))}
            </div>
          </section>
        )}

        {(items.data?.length ?? 0) > 0 && (
          <section className='flex flex-col gap-3'>
            <div className='flex flex-col gap-1'>
              <h2 className='text-xl font-semibold'>Itens</h2>
              <p className='text-sm text-muted-foreground'>Vão para a mochila do jogo que você escolher: entregue na página do jogo, em Jogar.</p>
            </div>
            <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
              {items.data?.map((offer) => (
                <ShopItemCard key={offer.id} offer={offer} balance={wallet.data?.balance ?? 0} games={bagGames} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  )
}
