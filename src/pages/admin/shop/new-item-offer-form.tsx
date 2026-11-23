import { useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'
import { Input } from '@/components/ui/input.tsx'
import { Label } from '@/components/ui/label.tsx'
import { VerticalCarouselPicker } from '@/components/vertical-carousel-picker.tsx'
import { createItemOffer, fetchItemCatalog, type GameItem } from '@/api/pokehub/economy.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { itemSprite } from '@/lib/sprites.ts'

const itemId = (item: GameItem) => item.id
const itemName = (item: GameItem) => item.name
const itemPocket = (item: GameItem) => (item.pocket === 'balls' ? 'Poké Balls' : 'Itens')
const itemImage = (item: GameItem) => (
  <img src={itemSprite(item.name)} alt='' draggable={false} className='size-10' style={{ imageRendering: 'pixelated' }} />
)

export function NewItemOfferForm () {
  const queryClient = useQueryClient()
  const catalog = useQuery({ queryKey: ['pokehub', 'admin', 'shop', 'catalog'], queryFn: fetchItemCatalog })
  const [selectedId, setSelectedId] = useState(68)
  const [quantity, setQuantity] = useState(1)
  const [price, setPrice] = useState(100)
  const [stock, setStock] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit (event: FormEvent) {
    event.preventDefault()
    setIsSaving(true)
    try {
      await createItemOffer({ itemId: selectedId, quantity, price, stock: stock === '' ? null : Number(stock) })
      toast.success('Item posto à venda.')
      await queryClient.invalidateQueries({ queryKey: ['pokehub'] })
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? 'Não foi possível criar a oferta.')
    } finally {
      setIsSaving(false)
    }
  }

  const selected = catalog.data?.find((item) => item.id === selectedId)

  return (
    <form onSubmit={handleSubmit} className='flex flex-col gap-5 rounded-2xl border p-5 sm:flex-row'>
      <VerticalCarouselPicker
        label='item'
        searchPlaceholder='Buscar item...'
        items={catalog.data ?? []}
        value={selectedId}
        isLoading={catalog.isLoading}
        getId={itemId}
        getName={itemName}
        getDetail={itemPocket}
        renderImage={itemImage}
        onChange={setSelectedId}
      />

      <div className='flex min-w-0 flex-1 flex-col gap-4'>
        {selected && (
          <div className='flex items-center gap-3'>
            <img src={itemSprite(selected.name)} alt='' className='size-16' style={{ imageRendering: 'pixelated' }} />
            <span className='min-w-0 truncate text-xl font-semibold'>{selected.name}</span>
          </div>
        )}
        <div className='grid gap-4 sm:grid-cols-3'>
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
        </div>
        <Button type='submit' disabled={isSaving || !selected} className='sm:self-end'>
          <Plus className='size-4' /> {isSaving ? 'Criando...' : 'Pôr à venda'}
        </Button>
      </div>
    </form>
  )
}
