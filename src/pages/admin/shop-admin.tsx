import { useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Seo } from '@/components/seo.tsx'
import { Button } from '@/components/ui/button.tsx'
import { Input } from '@/components/ui/input.tsx'
import { Label } from '@/components/ui/label.tsx'
import { CoinAmount } from '@/components/coin-amount.tsx'
import {
  createItemOffer,
  createOffer,
  fetchItemCatalog,
  fetchManagedItemOffers,
  fetchManagedOffers,
  updateItemOffer,
  updateOffer,
  type ItemOffer,
  type ShopOffer
} from '@/api/pokehub/economy.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { homeSprite, itemSprite } from '@/lib/sprites.ts'
import { camelCase, cn } from '@/lib/utils.ts'
import { AdminOnly } from './admin-only.tsx'
import { AdminTabs } from './admin-tabs.tsx'

const OFFERS_KEY = ['pokehub', 'admin', 'shop']

export function ShopAdmin () {
  return (
    <AdminOnly>
      <ShopAdminPage />
    </AdminOnly>
  )
}

function ShopAdminPage () {
  const offers = useQuery({ queryKey: OFFERS_KEY, queryFn: fetchManagedOffers })
  const [isCreating, setIsCreating] = useState(false)

  return (
    <>
      <Seo title='Admin · Loja' description='Gerencie as ofertas da loja' name='pokemon.app' type='user' />

      <div className='mx-auto flex w-full max-w-5xl flex-col gap-6'>
        <AdminTabs />

        <div className='flex flex-wrap items-center justify-between gap-3'>
          <h1 className='text-3xl font-bold tracking-tight'>Loja</h1>
          {!isCreating && <Button onClick={() => setIsCreating(true)}><Plus className='size-4' /> Nova oferta</Button>}
        </div>

        {isCreating && <NewOfferForm onDone={() => setIsCreating(false)} />}

        <div className='flex flex-col divide-y rounded-2xl border'>
          {offers.data?.length === 0 && <p className='p-5 text-sm text-muted-foreground'>Nenhuma oferta ainda.</p>}
          {offers.data?.map((offer) => <OfferRow key={offer.id} offer={offer} />)}
        </div>

        <ItemOffersAdmin />
      </div>
    </>
  )
}

function NewOfferForm ({ onDone }: { onDone: () => void }) {
  const queryClient = useQueryClient()
  const [speciesId, setSpeciesId] = useState(25)
  const [level, setLevel] = useState(5)
  const [isShiny, setIsShiny] = useState(false)
  const [price, setPrice] = useState(100)
  const [stock, setStock] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit (event: FormEvent) {
    event.preventDefault()
    setIsSaving(true)
    try {
      await createOffer({ speciesId, level, isShiny, price, stock: stock === '' ? null : Number(stock) })
      toast.success('Oferta criada.')
      await queryClient.invalidateQueries({ queryKey: ['pokehub'] })
      onDone()
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? 'Não foi possível criar a oferta.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className='flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row'>
      <img src={homeSprite(speciesId, isShiny)} alt='' className='size-28 self-center object-contain' />
      <div className='grid flex-1 gap-4 sm:grid-cols-3'>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='offer-species'>Nº na Pokédex</Label>
          <Input id='offer-species' type='number' min={1} max={1025} required value={speciesId} onChange={(e) => setSpeciesId(Number(e.target.value))} />
        </div>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='offer-level'>Nível</Label>
          <Input id='offer-level' type='number' min={1} max={100} required value={level} onChange={(e) => setLevel(Number(e.target.value))} />
        </div>
        <label className='flex items-center gap-2 self-end pb-2 text-sm'>
          <input type='checkbox' checked={isShiny} onChange={(e) => setIsShiny(e.target.checked)} /> Shiny
        </label>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='offer-price'>Preço (moedas)</Label>
          <Input id='offer-price' type='number' min={1} required value={price} onChange={(e) => setPrice(Number(e.target.value))} />
        </div>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='offer-stock'>Estoque</Label>
          <Input id='offer-stock' type='number' min={0} placeholder='Sem limite' value={stock} onChange={(e) => setStock(e.target.value)} />
        </div>
        <div className='flex items-end gap-2'>
          <Button type='submit' disabled={isSaving}>{isSaving ? 'Criando...' : 'Criar'}</Button>
          <Button type='button' variant='outline' disabled={isSaving} onClick={onDone}>Cancelar</Button>
        </div>
      </div>
    </form>
  )
}

function OfferRow ({ offer }: { offer: ShopOffer }) {
  const queryClient = useQueryClient()
  const [price, setPrice] = useState(offer.price)
  const [stock, setStock] = useState(offer.stock === null ? '' : String(offer.stock))
  const [isSaving, setIsSaving] = useState(false)

  async function save (isActive: boolean) {
    setIsSaving(true)
    try {
      await updateOffer(offer.id, { price, stock: stock === '' ? null : Number(stock), isActive })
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
      <img src={homeSprite(offer.speciesId, offer.isShiny)} alt='' className='size-14 object-contain' />
      <div className='flex min-w-40 flex-1 flex-col'>
        <span className='flex items-center gap-1.5 font-semibold'>
          {camelCase(offer.speciesName)}
          {offer.isShiny && <Sparkles className='size-4 text-yellow-400' />}
          {offer.isRare && <span className='rounded-full bg-amber-500 px-1.5 text-[0.65rem] text-white'>Raro</span>}
        </span>
        <span className='text-sm text-muted-foreground'>Nv. {offer.level} · <CoinAmount amount={offer.price} className='text-sm' /></span>
      </div>
      <div className='flex items-end gap-2'>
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

function ItemOffersAdmin () {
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

function ItemOfferRow ({ offer }: { offer: ItemOffer }) {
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
      <div className='flex items-end gap-2'>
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
