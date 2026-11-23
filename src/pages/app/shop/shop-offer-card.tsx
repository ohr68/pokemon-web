import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'
import { CoinAmount } from '@/components/coin-amount.tsx'
import { buyOffer, type ShopOffer } from '@/api/pokehub/economy.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { homeSprite } from '@/lib/sprites.ts'
import { camelCase, cn } from '@/lib/utils.ts'

export function ShopOfferCard ({ offer, balance }: { offer: ShopOffer, balance: number }) {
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
