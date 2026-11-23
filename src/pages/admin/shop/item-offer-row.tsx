import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'
import { Input } from '@/components/ui/input.tsx'
import { Label } from '@/components/ui/label.tsx'
import { CoinAmount } from '@/components/coin-amount.tsx'
import { updateItemOffer, type ItemOffer } from '@/api/pokehub/economy.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { itemSprite } from '@/lib/sprites.ts'
import { cn } from '@/lib/utils.ts'

export function ItemOfferRow ({ offer }: { offer: ItemOffer }) {
  const queryClient = useQueryClient()
  const [price, setPrice] = useState(offer.price)
  const [stock, setStock] = useState(offer.stock === null ? '' : String(offer.stock))
  const [isSaving, setIsSaving] = useState(false)

  async function save (isActive: boolean) {
    setIsSaving(true)
    try {
      await updateItemOffer(offer.id, { price, stock: stock === '' ? null : Number(stock), isActive })
      await queryClient.invalidateQueries({ queryKey: ['pokehub'] })
      toast.success('Oferta atualizada.')
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? 'Não foi possível salvar.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className={cn('flex flex-wrap items-center gap-4 p-4', !offer.isActive && 'opacity-60')}>
      <img src={itemSprite(offer.itemName)} alt='' className='size-10' style={{ imageRendering: 'pixelated' }} />
      <div className='flex min-w-40 flex-1 flex-col'>
        <span className='font-semibold'>{offer.itemName} × {offer.quantity}</span>
        <CoinAmount amount={offer.price} className='text-sm' />
      </div>
      <div className='flex w-full flex-wrap items-end gap-2 sm:w-auto'>
        <div className='flex flex-col gap-1'>
          <Label className='text-xs'>Preço</Label>
          <Input type='number' min={1} className='w-24' value={price} onChange={(e) => setPrice(Number(e.target.value))} />
        </div>
        <div className='flex flex-col gap-1'>
          <Label className='text-xs'>Estoque</Label>
          <Input type='number' min={0} className='w-24' placeholder='Sem limite' value={stock} onChange={(e) => setStock(e.target.value)} />
        </div>
        <Button variant='outline' disabled={isSaving} onClick={() => save(offer.isActive)}>Salvar</Button>
        <Button variant={offer.isActive ? 'ghost' : 'default'} disabled={isSaving} onClick={() => save(!offer.isActive)}>
          {offer.isActive ? 'Tirar da loja' : 'Pôr à venda'}
        </Button>
      </div>
    </div>
  )
}
