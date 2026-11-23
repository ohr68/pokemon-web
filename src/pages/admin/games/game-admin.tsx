import { Link } from 'react-router-dom'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { Seo } from '@/components/seo.tsx'
import { PageLoading } from '@/components/page-loading.tsx'
import { Button } from '@/components/ui/button.tsx'
import { apiUrl } from '@/api/pokehub/games.ts'
import { CartridgeIcon } from '@/components/icons/cartridge-icon.tsx'
import { AdminOnly } from '../admin-only.tsx'
import { GameDetailsSection } from './game-details-section.tsx'
import { GameImagesSection } from './game-images-section.tsx'
import { GameRomSection } from './game-rom-section.tsx'
import { GameWebhookSection } from './game-webhook-section.tsx'
import { PowerButton } from './power-button.tsx'
import { useGame } from './use-game.ts'

export function GameAdmin () {
  return (
    <AdminOnly>
      <GameAdminPage />
    </AdminOnly>
  )
}

function GameAdminPage () {
  const { game, refresh } = useGame()

  if (game.isLoading) return <PageLoading />
  if (!game.data) return <p className='text-center text-muted-foreground'>Jogo não encontrado.</p>

  const data = game.data
  const icon = data.files.find((f) => f.kind === 'Icon')

  return (
    <>
      <Seo title={`Admin · ${data.name}`} description='Gerencie o jogo' name='pokemon.app' type='user' />

      <div className='mx-auto flex w-full max-w-5xl flex-col gap-6'>
        <div className='flex flex-wrap items-center gap-4'>
          <Link to='/admin/games' aria-label='Voltar aos jogos' className='text-muted-foreground hover:text-foreground'>
            <ArrowLeft className='size-5' />
          </Link>
          {icon?.url
            ? <img src={apiUrl(icon.url)} alt='' className='size-12 rounded-xl object-cover' />
            : <span className='flex size-12 items-center justify-center rounded-xl bg-muted'><CartridgeIcon className='w-8 text-muted-foreground' /></span>}
          <div className='flex min-w-0 flex-1 flex-col'>
            <h1 className='truncate text-2xl font-bold tracking-tight'>{data.name}</h1>
            <span className='text-sm text-muted-foreground'>{data.slug} · {data.clientId}</span>
          </div>
          {data.isActive && (
            <Button variant='outline' asChild>
              <Link to={`/play/${data.slug}`}><ExternalLink className='size-4' /> Abrir</Link>
            </Button>
          )}
          <PowerButton game={data} onChanged={refresh} />
        </div>

        <GameDetailsSection game={data} onSaved={refresh} />
        <GameImagesSection game={data} onChanged={refresh} />
        <GameRomSection game={data} onChanged={refresh} />
        <GameWebhookSection game={data} onChanged={refresh} />
      </div>
    </>
  )
}
