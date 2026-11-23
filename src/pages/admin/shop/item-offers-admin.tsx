import { useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'
import { Input } from '@/components/ui/input.tsx'
import { Label } from '@/components/ui/label.tsx'
import { createItemOffer, fetchItemCatalog, fetchManagedItemOffers } from '@/api/pokehub/economy.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { ItemOfferRow } from './item-offer-row.tsx'

export function ItemOffersAdmin () {
  const queryClient = useQueryClient()
  const offers = useQuery({ queryKey: ['pokehub', 'admin', 'shop', 'items'], queryFn: fetchManagedItemOffers })
  const catalog = useQuery({ queryKey: ['pokehub', 'admin', 'shop', 'catalog'], queryFn: fetchItemCatalog })
  const [itemId, setItemId] = useState(68)
  const [quantity, setQuantity] = useState(1)
  const [price, setPrice] = useState(100)
  const [stock, setStock] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit (event: FormEvent) {
    event.preventDefault()
    setIsSaving(true)
    try {
      await createItemOffer({ itemId, quantity, price, stock: stock === '' ? null : Number(stock) })
      toast.success('Item posto à venda.')
      await queryClient.invalidateQueries({ queryKey: ['pokehub'] })
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? 'Não foi possível criar a oferta.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className='flex flex-col gap-4'>
      <h2 className='text-2xl font-bold tracking-tight'>Itens</h2>

      <form onSubmit={handleSubmit} className='grid items-end gap-4 rounded-2xl border p-5 sm:grid-cols-5'>
        <div className='flex flex-col gap-1.5 sm:col-span-2'>
          <Label htmlFor='item-offer-item'>Item</Label>
          <select
            id='item-offer-item'
            value={itemId}
            onChange={(e) => setItemId(Number(e.target.value))}
            className='h-9 rounded-md border border-input bg-background px-2 text-sm'
          >
            {catalog.data?.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </div>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='item-offer-quantity'>Quantidade</Label>
          <Input id='item-offer-quantity' type='number' min={1} max={99} required value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
        </div>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='item-offer-price'>Preço (moedas)</Label>
          <Input id='item-offer-price' type='number' min={1} required value={price} onChange={(e) => setPrice(Number(e.target.value))} />
        </div>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='item-offer-stock'>Estoque</Label>
          <Input id='item-offer-stock' type='number' min={0} placeholder='Sem limite' value={stock} onChange={(e) => setStock(e.target.value)} />
        </div>
        <Button type='submit' disabled={isSaving} className='sm:col-span-5 sm:justify-self-end'>
          <Plus className='size-4' /> {isSaving ? 'Criando...' : 'Pôr à venda'}
        </Button>
      </form>

      <div className='flex flex-col divide-y rounded-2xl border'>
        {offers.data?.length === 0 && <p className='p-5 text-sm text-muted-foreground'>Nenhum item à venda ainda.</p>}
        {offers.data?.map((offer) => <ItemOfferRow key={offer.id} offer={offer} />)}
      </div>
    </section>
  )
}
