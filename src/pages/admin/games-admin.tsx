import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { CartridgeIcon } from '@/components/icons/cartridge-icon.tsx'
import { toast } from 'sonner'
import { Seo } from '@/components/seo.tsx'
import { Button } from '@/components/ui/button.tsx'
import { Input } from '@/components/ui/input.tsx'
import { Label } from '@/components/ui/label.tsx'
import { Textarea } from '@/components/ui/textarea.tsx'
import { apiUrl, fetchManagedGames, registerGame, uploadGameFile } from '@/api/pokehub/games.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { cn } from '@/lib/utils.ts'
import { AdminOnly } from './admin-only.tsx'
import { AdminTabs } from './admin-tabs.tsx'

export function GamesAdmin () {
  return (
    <AdminOnly>
      <GamesAdminPage />
    </AdminOnly>
  )
}

function GamesAdminPage () {
  const games = useQuery({ queryKey: ['pokehub', 'admin', 'games'], queryFn: fetchManagedGames })
  const [isCreating, setIsCreating] = useState(false)

  return (
    <>
      <Seo title='Admin · Jogos' description='Gerencie os jogos do PokeHub' name='pokemon.app' type='user' />

      <div className='mx-auto flex w-full max-w-5xl flex-col gap-6'>
        <AdminTabs />

        <div className='flex flex-wrap items-center justify-between gap-3'>
          <h1 className='text-3xl font-bold tracking-tight'>Jogos</h1>
          {!isCreating && <Button onClick={() => setIsCreating(true)}><Plus className='size-4' /> Novo jogo</Button>}
        </div>

        {isCreating && <NewGameForm onCancel={() => setIsCreating(false)} />}

        <div className='flex flex-col divide-y rounded-2xl border'>
          {games.data?.map((game) => {
            const icon = game.files.find((f) => f.kind === 'Icon')
            const rom = game.files.find((f) => f.kind === 'Rom')

            return (
              <Link key={game.id} to={`/admin/games/${game.id}`} className='flex items-center gap-4 p-4 transition-colors hover:bg-muted/50'>
                {icon?.url
                  ? <img src={apiUrl(icon.url)} alt='' className='size-10 rounded-lg object-cover' />
                  : <span className='flex size-10 items-center justify-center rounded-lg bg-muted'><CartridgeIcon className='w-7 text-muted-foreground' /></span>}
                <div className='flex min-w-0 flex-1 flex-col'>
                  <span className='truncate font-semibold'>{game.name}</span>
                  <span className='truncate text-sm text-muted-foreground'>{game.slug} · {rom ? 'com ROM' : 'sem ROM'}</span>
                </div>
                <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', game.isActive ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-muted text-muted-foreground')}>
                  {game.isActive ? 'Ligado' : 'Desligado'}
                </span>
              </Link>
            )
          })}
        </div>
      </div>
    </>
  )
}

function toSlug (name: string) {
  return name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)
}

// Registers the game (PokeHub creates its sign-in client), then uploads its icon.
function NewGameForm ({ onCancel }: { onCancel: () => void }) {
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
