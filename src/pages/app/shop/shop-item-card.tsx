import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'
import { CoinAmount } from '@/components/coin-amount.tsx'
import { buyItemOffer, type ItemOffer } from '@/api/pokehub/economy.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { itemSprite } from '@/lib/sprites.ts'

export function ShopItemCard ({ offer, balance }: { offer: ItemOffer, balance: number }) {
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
