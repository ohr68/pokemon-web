import { Gamepad2 } from 'lucide-react'
import type { PokemonGameStatus } from '@/@types/pokehub.ts'
import { cn } from '@/lib/utils.ts'
import { BattleDetails } from './battle-details.tsx'
import { shortGameName } from '@/lib/game-names.ts'

export function GameStatusCard ({ game }: { game: PokemonGameStatus }) {
  const place = game.isAwaitingDelivery ? 'Aguardando entrega' : game.isHere ? 'Está aqui agora' : 'Já passou por aqui'

  return (
    <article className='flex flex-col gap-4 rounded-xl border bg-card p-5'>
      <header className='flex flex-wrap items-center justify-between gap-2'>
        <span className='flex items-center gap-2 font-semibold'>
          <Gamepad2 className='size-5' /> {shortGameName(game.gameName)}
          {game.level !== null && <span className='text-sm font-normal text-muted-foreground'>Nv. {game.level}</span>}
        </span>
        <span className={cn(
          'rounded-full px-2.5 py-0.5 text-xs font-medium',
          game.isHere && !game.isAwaitingDelivery ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-muted text-muted-foreground'
        )}
        >
          {place}
        </span>
      </header>

      {game.battleData
        ? <BattleDetails json={game.battleData} />
        : <p className='text-sm text-muted-foreground'>Sem dados ainda: sincronize este jogo com o Pokémon dentro dele.</p>}

      {game.updatedOnUtc && (
        <span className='text-xs text-muted-foreground'>
          {game.isHere ? 'Última sincronização' : 'Como estava na última sincronização'}: {new Date(game.updatedOnUtc).toLocaleString()}
        </span>
      )}
    </article>
  )
}
