import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button.tsx'
import { Input } from '@/components/ui/input.tsx'
import { Label } from '@/components/ui/label.tsx'
import { Textarea } from '@/components/ui/textarea.tsx'
import { registerGame, uploadGameFile } from '@/api/pokehub/games.ts'
import { getProblem } from '@/lib/pokehub-api.ts'

function toSlug (name: string) {
  return name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)
}

// Registers the game (PokeHub creates its sign-in client), then uploads its icon.
export function NewGameForm ({ onCancel }: { onCancel: () => void }) {
  const navigate = useNavigate()
  const origin = window.location.origin
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [description, setDescription] = useState('')
  const [icon, setIcon] = useState<File | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const effectiveSlug = slugTouched ? slug : toSlug(name)

  async function handleSubmit (event: FormEvent) {
    event.preventDefault()
    if (!icon) return

    setIsSaving(true)
    try {
      // Games that run in pokemon-web's emulator sign players in from the Jogar page.
      const game = await registerGame({
        name: name.trim(),
        slug: effectiveSlug,
        description: description.trim() || null,
        url: `${origin}/play/${effectiveSlug}`,
        redirectUris: [`${origin}/play`],
        webOrigins: [origin]
      })
      await uploadGameFile(game.id, 'icon', icon)

      toast.success('Jogo criado. Envie a ROM e a capa na página do jogo.')
      navigate(`/admin/games/${game.id}`)
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? 'Não foi possível criar o jogo.')
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className='flex flex-col gap-4 rounded-2xl border p-5'>
      <h2 className='text-lg font-semibold'>Novo jogo</h2>

      <div className='grid gap-4 sm:grid-cols-2'>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='game-name'>Nome</Label>
          <Input id='game-name' required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} placeholder='Pokémon Emerald' />
        </div>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='game-slug'>Slug</Label>
          <Input
            id='game-slug'
            required
            pattern='[a-z0-9]+(-[a-z0-9]+)*'
            maxLength={40}
            value={effectiveSlug}
            onChange={(e) => { setSlugTouched(true); setSlug(e.target.value) }}
          />
          <span className='text-xs text-muted-foreground'>Endereço do jogo: /play/{effectiveSlug || '...'}</span>
        </div>
      </div>

      <div className='flex flex-col gap-1.5'>
        <Label htmlFor='game-description'>Descrição</Label>
        <Textarea id='game-description' maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>

      <div className='flex flex-col gap-1.5'>
        <Label htmlFor='game-icon'>Ícone</Label>
        <Input id='game-icon' type='file' required accept='image/png,image/jpeg,image/webp,image/gif' onChange={(e) => setIcon(e.target.files?.[0] ?? null)} />
        <span className='text-xs text-muted-foreground'>Uma imagem quadrada, até 5 MB.</span>
      </div>

      <div className='flex gap-2'>
        <Button type='submit' disabled={isSaving || !icon}>{isSaving ? 'Criando...' : 'Criar jogo'}</Button>
        <Button type='button' variant='outline' onClick={onCancel} disabled={isSaving}>Cancelar</Button>
      </div>
    </form>
  )
}
