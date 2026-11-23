import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { CartridgeIcon } from '@/components/icons/cartridge-icon.tsx'
import { Seo } from '@/components/seo.tsx'
import { Button } from '@/components/ui/button.tsx'
import { apiUrl, fetchManagedGames } from '@/api/pokehub/games.ts'
import { cn } from '@/lib/utils.ts'
import { AdminOnly } from '../admin-only.tsx'
import { AdminTabs } from '../admin-tabs.tsx'
import { NewGameForm } from './new-game-form.tsx'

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
