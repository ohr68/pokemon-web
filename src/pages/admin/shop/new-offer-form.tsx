import { useCallback, useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { Species } from '@/@types/pokehub.ts'
import { Button } from '@/components/ui/button.tsx'
import { Input } from '@/components/ui/input.tsx'
import { Label } from '@/components/ui/label.tsx'
import { PokemonTypeBadge } from '@/components/pokemon/pokemon-type-badge.tsx'
import { VerticalCarouselPicker } from '@/components/vertical-carousel-picker.tsx'
import { createOffer } from '@/api/pokehub/economy.ts'
import { useAllSpecies } from '@/hooks/use-all-species.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { homeSprite } from '@/lib/sprites.ts'
import { camelCase, getFormattedNumber } from '@/lib/utils.ts'

const speciesKey = (species: Species) => species.id
const speciesName = (species: Species) => camelCase(species.name)
const speciesNumber = (species: Species) => getFormattedNumber(species.id)

export function NewOfferForm ({ onDone }: { onDone: () => void }) {
  const queryClient = useQueryClient()
  const species = useAllSpecies()
  const [speciesId, setSpeciesId] = useState(25)
  const [level, setLevel] = useState(5)
  const [isShiny, setIsShiny] = useState(false)
  const [price, setPrice] = useState(100)
  const [stock, setStock] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const renderImage = useCallback((item: Species) => (
    <img src={homeSprite(item.id, isShiny)} alt='' draggable={false} loading='lazy' className='size-14 object-contain' />
  ), [isShiny])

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

  const selected = species.data?.find((item) => item.id === speciesId)

  return (
    <form onSubmit={handleSubmit} className='flex flex-col gap-5 rounded-2xl border p-5 sm:flex-row'>
      <VerticalCarouselPicker
        label='Pokémon'
        searchPlaceholder='Nome ou número...'
        items={species.data ?? []}
        value={speciesId}
        isLoading={species.isLoading}
        getId={speciesKey}
        getName={speciesName}
        getDetail={speciesNumber}
        renderImage={renderImage}
        onChange={setSpeciesId}
      />

      <div className='flex min-w-0 flex-1 flex-col gap-4'>
        {selected && (
          <div className='flex items-center gap-3'>
            <img src={homeSprite(selected.id, isShiny)} alt='' className='size-28 shrink-0 object-contain' />
            <div className='flex min-w-0 flex-col gap-1'>
              <span className='truncate text-xl font-semibold'>{speciesName(selected)}</span>
              <span className='text-sm text-muted-foreground'>{speciesNumber(selected)}</span>
              <span className='flex flex-wrap gap-y-1'>
                <PokemonTypeBadge type={selected.primaryType} />
                {selected.secondaryType && <PokemonTypeBadge type={selected.secondaryType} />}
              </span>
            </div>
          </div>
        )}

        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          <div className='flex flex-col gap-1.5'>
            <Label htmlFor='offer-level'>Nível</Label>
            <Input id='offer-level' type='number' min={1} max={100} required value={level} onChange={(e) => setLevel(Number(e.target.value))} />
          </div>
          <div className='flex flex-col gap-1.5'>
            <Label htmlFor='offer-price'>Preço (moedas)</Label>
            <Input id='offer-price' type='number' min={1} required value={price} onChange={(e) => setPrice(Number(e.target.value))} />
          </div>
          <div className='flex flex-col gap-1.5'>
            <Label htmlFor='offer-stock'>Estoque</Label>
            <Input id='offer-stock' type='number' min={0} placeholder='Sem limite' value={stock} onChange={(e) => setStock(e.target.value)} />
          </div>
        </div>

        <label className='flex w-fit items-center gap-2 text-sm'>
          <input type='checkbox' checked={isShiny} onChange={(e) => setIsShiny(e.target.checked)} /> Shiny
        </label>

        <div className='flex flex-wrap gap-2 sm:justify-end'>
          <Button type='submit' disabled={isSaving || !selected}>{isSaving ? 'Criando...' : 'Criar'}</Button>
          <Button type='button' variant='outline' disabled={isSaving} onClick={onDone}>Cancelar</Button>
        </div>
      </div>
    </form>
  )
}
