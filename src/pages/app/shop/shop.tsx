import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ShoppingBag, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Seo } from '@/components/seo.tsx'
import { PageLoading } from '@/components/page-loading.tsx'
import { Button } from '@/components/ui/button.tsx'
import { CoinAmount } from '@/components/coin-amount.tsx'
import { buyItemOffer, buyOffer, fetchItemOffers, fetchShop, type ItemOffer, type ShopOffer } from '@/api/pokehub/economy.ts'
import { useWallet } from '@/hooks/use-wallet.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { homeSprite, itemSprite } from '@/lib/sprites.ts'
import { camelCase, cn } from '@/lib/utils.ts'

// Pokémon for sale with coins. What's bought goes to the trainer's hub, from where it can
// be moved into a game.
export function Shop () {
  const offers = useQuery({ queryKey: ['pokehub', 'shop'], queryFn: fetchShop })
  const items = useQuery({ queryKey: ['pokehub', 'shop', 'items'], queryFn: fetchItemOffers })
  const wallet = useWallet()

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
                <OfferCard key={offer.id} offer={offer} balance={wallet.data?.balance ?? 0} />
              ))}
            </div>
          </section>
        )}

        {(items.data?.length ?? 0) > 0 && (
          <section className='flex flex-col gap-3'>
            <div className='flex flex-col gap-1'>
              <h2 className='text-xl font-semibold'>Itens</h2>
              <p className='text-sm text-muted-foreground'>Vão para a mochila do FireRed: entregue na página do jogo, em Jogar.</p>
            </div>
            <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
              {items.data?.map((offer) => (
                <ItemCard key={offer.id} offer={offer} balance={wallet.data?.balance ?? 0} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  )
}

function OfferCard ({ offer, balance }: { offer: ShopOffer, balance: number }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [isBuying, setIsBuying] = useState(false)
  const name = camelCase(offer.speciesName)
  const canAfford = balance >= offer.price

  async function handleBuy () {
    setIsBuying(true)
    try {
      const result = await buyOffer(offer.id)
      toast.success(`${name} está no seu hub! Saldo: ${result.balance} moedas.`, {
        action: { label: 'Ver', onClick: () => navigate('/my-pokemon') }
      })
      setConfirming(false)
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? 'Não foi possível comprar.')
    } finally {
      setIsBuying(false)
      await queryClient.invalidateQueries({ queryKey: ['pokehub'] })
    }
  }

  return (
    <div className='flex flex-col overflow-hidden rounded-2xl border bg-card'>
      <div className={cn('relative flex aspect-square items-center justify-center bg-gradient-to-b', offer.isRare ? 'from-amber-400/25 to-transparent' : 'from-muted to-transparent')}>
        <img src={homeSprite(offer.speciesId, offer.isShiny)} alt={name} loading='lazy' className='h-3/4 w-3/4 object-contain drop-shadow-lg' />
        <div className='absolute left-3 top-3 flex gap-1'>
          {offer.isRare && <span className='rounded-full bg-amber-500 px-2 py-0.5 text-xs font-semibold text-white'>Raro</span>}
          {offer.isShiny && <span className='flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-xs font-semibold text-yellow-300'><Sparkles className='size-3' /> Shiny</span>}
        </div>
        {offer.stock !== null && (
          <span className='absolute right-3 top-3 rounded-full bg-black/50 px-2 py-0.5 text-xs text-white'>
            {offer.stock} {offer.stock === 1 ? 'restante' : 'restantes'}
          </span>
        )}
      </div>
      <div className='flex flex-1 flex-col gap-3 p-4'>
        <div className='flex items-baseline justify-between gap-2'>
          <span className='truncate text-lg font-semibold'>{name}</span>
          <span className='text-sm text-muted-foreground'>Nv. {offer.level}</span>
        </div>
        <CoinAmount amount={offer.price} className='text-lg' />
        {confirming
          ? (
            <div className='mt-auto flex gap-2'>
              <Button className='flex-1' disabled={isBuying} onClick={handleBuy}>{isBuying ? 'Comprando...' : 'Confirmar'}</Button>
              <Button variant='outline' disabled={isBuying} onClick={() => setConfirming(false)}>Cancelar</Button>
            </div>
            )
          : (
            <Button className='mt-auto' disabled={!canAfford} onClick={() => setConfirming(true)}>
              {canAfford ? 'Comprar' : 'Moedas insuficientes'}
            </Button>
            )}
      </div>
    </div>
  )
}

function ItemCard ({ offer, balance }: { offer: ItemOffer, balance: number }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [isBuying, setIsBuying] = useState(false)
  const canAfford = balance >= offer.price

  async function handleBuy () {
    setIsBuying(true)
    try {
      const result = await buyItemOffer(offer.id)
      toast.success(`${offer.itemName} comprado! Saldo: ${result.balance} moedas.`, {
        action: { label: 'Entregar', onClick: () => navigate('/play/firered') }
      })
      setConfirming(false)
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? 'Não foi possível comprar.')
    } finally {
      setIsBuying(false)
      await queryClient.invalidateQueries({ queryKey: ['pokehub'] })
    }
  }

  return (
    <div className='flex flex-col gap-3 rounded-2xl border bg-card p-4'>
      <div className='flex items-center gap-3'>
        <img src={itemSprite(offer.itemName)} alt='' loading='lazy' className='size-12 shrink-0' style={{ imageRendering: 'pixelated' }} />
        <div className='flex min-w-0 flex-col'>
          <span className='truncate font-semibold'>{offer.itemName}</span>
          <span className='text-sm text-muted-foreground'>
            × {offer.quantity}{offer.stock !== null && ` · ${offer.stock} ${offer.stock === 1 ? 'restante' : 'restantes'}`}
          </span>
        </div>
      </div>
      <CoinAmount amount={offer.price} className='text-lg' />
      {confirming
        ? (
          <div className='mt-auto flex gap-2'>
            <Button className='flex-1' disabled={isBuying} onClick={handleBuy}>{isBuying ? 'Comprando...' : 'Confirmar'}</Button>
            <Button variant='outline' disabled={isBuying} onClick={() => setConfirming(false)}>Cancelar</Button>
          </div>
          )
        : (
          <Button className='mt-auto' disabled={!canAfford} onClick={() => setConfirming(true)}>
            {canAfford ? 'Comprar' : 'Moedas insuficientes'}
          </Button>
          )}
    </div>
  )
}
