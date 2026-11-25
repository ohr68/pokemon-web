import { Link } from 'react-router-dom'
import { MoreHorizontal, Settings, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import type { GameDetails } from '@/api/pokehub/games.ts'
import { GameIcon } from '@/components/icons/game-icon.tsx'
import { Button } from '@/components/ui/button.tsx'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu.tsx'
import { usePermissions } from '@/hooks/use-permissions.ts'
import { forgetCachedRom } from '@/lib/rom-storage.ts'

export interface GameHeaderProps {
  game: GameDetails
  // Played on a console or another app, with no ROM here: only its save comes to PokeHub.
  isPlayedElsewhere?: boolean
}

export function GameHeader ({ game, isPlayedElsewhere = false }: GameHeaderProps) {
  const { isAdmin } = usePermissions()

  async function handleForgetCache () {
    await forgetCachedRom(game.slug)
    toast.success('ROM removida do cache deste navegador. Ela será baixada de novo na próxima visita.')
  }

  return (
    <header className='flex items-center gap-4 border-b px-5 py-4'>
      <GameIcon iconUrl={game.iconUrl} className='size-10 shrink-0 rounded-lg' defaultIconClassName='text-muted-foreground' />
      <div className='flex min-w-0 flex-1 flex-col'>
        <span className='truncate text-lg font-semibold'>{game.name}</span>
        <span className='truncate text-sm text-muted-foreground'>
          {isPlayedElsewhere ? 'Jogado no console ou no Azahar' : game.rom ? 'ROM armazenada neste navegador' : new URL(game.url).origin !== window.location.origin ? 'Roda no próprio site' : 'Sem ROM ainda'}
        </span>
      </div>
      {isAdmin && !isPlayedElsewhere && (
        <Button variant='outline' asChild>
          <Link to={`/admin/games/${game.id}`}>Trocar ROM</Link>
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant='outline' size='icon' aria-label='Mais opções'>
            <MoreHorizontal className='size-4' />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          {!isPlayedElsewhere && (
            <DropdownMenuItem onClick={handleForgetCache} disabled={!game.rom}>
              <Trash2 className='size-4' /> Limpar cache da ROM
            </DropdownMenuItem>
          )}
          {isAdmin && (
            <DropdownMenuItem asChild>
              <Link to={`/admin/games/${game.id}`}><Settings className='size-4' /> Gerenciar jogo</Link>
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
