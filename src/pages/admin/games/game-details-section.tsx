import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'
import { Input } from '@/components/ui/input.tsx'
import { Label } from '@/components/ui/label.tsx'
import { Textarea } from '@/components/ui/textarea.tsx'
import { updateGame, type ManagedGame } from '@/api/pokehub/games.ts'
import { AdminSection } from './admin-section.tsx'
import { failed } from './use-game.ts'

// Where each generation ends in the National Dex.
const GENERATIONS = [151, 251, 386, 493, 649, 721, 809, 905, 1025]

export function GameDetailsSection ({ game, onSaved }: { game: ManagedGame, onSaved: () => void }) {
  const [name, setName] = useState(game.name)
  const [description, setDescription] = useState(game.description ?? '')
  const [rateLimit, setRateLimit] = useState(game.rateLimitPerMinute)
  const [maxSpeciesId, setMaxSpeciesId] = useState(game.maxSpeciesId)
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit (event: FormEvent) {
    event.preventDefault()
    setIsSaving(true)
    try {
      await updateGame(game.id, { name: name.trim(), description: description.trim() || null, rateLimitPerMinute: rateLimit, maxSpeciesId })
      toast.success('Detalhes salvos.')
      await onSaved()
    } catch (error) {
      failed(error, 'Não foi possível salvar.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <AdminSection title='Detalhes'>
      <form onSubmit={handleSubmit} className='flex flex-col gap-4'>
        <div className='grid gap-4 sm:grid-cols-[1fr_auto]'>
          <div className='flex flex-col gap-1.5'>
            <Label htmlFor='name'>Nome</Label>
            <Input id='name' required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className='flex flex-col gap-1.5'>
            <Label htmlFor='rate-limit'>Limite por jogador</Label>
            <div className='flex items-center gap-2'>
              <Input id='rate-limit' type='number' min={10} max={10000} className='w-28' value={rateLimit} onChange={(e) => setRateLimit(Number(e.target.value))} />
              <span className='text-sm text-muted-foreground'>req/min</span>
            </div>
          </div>
        </div>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='description'>Descrição</Label>
          <Textarea id='description' maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='max-species'>Pokémon neste jogo</Label>
          <select
            id='max-species'
            value={maxSpeciesId ?? ''}
            onChange={(e) => setMaxSpeciesId(e.target.value === '' ? null : Number(e.target.value))}
            className='h-9 w-full max-w-xs rounded-md border border-input bg-background px-2 text-sm'
          >
            <option value=''>Todos</option>
            {(maxSpeciesId !== null && !GENERATIONS.includes(maxSpeciesId)) && <option value={maxSpeciesId}>Até #{maxSpeciesId}</option>}
            {GENERATIONS.map((last, index) => (
              <option key={last} value={last}>Até a geração {index + 1} (#{last})</option>
            ))}
          </select>
          <span className='text-xs text-muted-foreground'>Pokémon fora desse limite não podem ser enviados a este jogo.</span>
        </div>
        <div><Button type='submit' disabled={isSaving}>{isSaving ? 'Salvando...' : 'Salvar'}</Button></div>
      </form>
    </AdminSection>
  )
}
