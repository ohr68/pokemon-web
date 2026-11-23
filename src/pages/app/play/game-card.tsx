import { Link } from 'react-router-dom'
import { apiUrl, type Game } from '@/api/pokehub/games.ts'
import { CartridgeIcon } from '@/components/icons/cartridge-icon.tsx'
import { GameIcon } from '@/components/icons/game-icon.tsx'

export function GameCard ({ game }: { game: Game }) {
  return (
    <Link
      to={`/play/${game.slug}`}
      className='group flex flex-col overflow-hidden rounded-2xl border bg-card transition-colors hover:border-primary/60'
    >
      <div className='relative aspect-video overflow-hidden bg-[radial-gradient(ellipse_at_center,rgba(239,68,68,0.35),transparent_65%)] bg-black'>
        {game.coverUrl
          ? <img src={apiUrl(game.coverUrl)} alt='' className='size-full object-cover transition-transform duration-300 group-hover:scale-105' />
          : <CartridgeIcon className='absolute inset-0 m-auto h-auto w-24 text-red-500/80 drop-shadow-[0_0_10px_rgba(239,68,68,0.5)]' />}
      </div>
      <div className='flex items-start gap-3 p-4'>
        {game.iconUrl
          ? <GameIcon iconUrl={game.iconUrl} className='size-10 shrink-0 rounded-lg ring-1 ring-border' />
          : <span className='flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted'><CartridgeIcon className='w-7 text-muted-foreground' /></span>}
        <div className='flex min-w-0 flex-col gap-0.5'>
          <span className='truncate font-semibold'>{game.name}</span>
          {game.description && <span className='line-clamp-2 text-sm text-muted-foreground'>{game.description}</span>}
        </div>
      </div>
    </Link>
  )
}
