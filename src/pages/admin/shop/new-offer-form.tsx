import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'
import { Input } from '@/components/ui/input.tsx'
import { Label } from '@/components/ui/label.tsx'
import { createOffer } from '@/api/pokehub/economy.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { homeSprite } from '@/lib/sprites.ts'

export function NewOfferForm ({ onDone }: { onDone: () => void }) {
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
