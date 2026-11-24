import { Gamepad2 } from 'lucide-react'
import { type PlayerGameStats } from '@/api/pokehub/progression.ts'
import { Headline } from './game-stats-headline.tsx'
import { shortGameName } from '@/lib/game-names.ts'

// The counters worth showing, in order. A game that doesn't report one just skips it.
const COUNTER_LABELS: Array<[string, string]> = [
  ['steps', 'Passos'],
  ['totalBattles', 'Batalhas'],
  ['wildBattles', 'Selvagens'],
  ['trainerBattles', 'Contra treinadores'],
  ['captures', 'Capturas'],
  ['fishingCaptures', 'Pescados'],
  ['eggsHatched', 'Ovos chocados'],
  ['evolutions', 'Evoluções'],
  ['pokemonCenter', 'Centro Pokémon'],
  ['hallOfFame', 'Hall da Fama'],
  ['saves', 'Saves']
]

export function GameStatsCard ({ game }: { game: PlayerGameStats }) {
  const counters = COUNTER_LABELS.filter(([name]) => game.counters[name] !== undefined)

  return (
    <div className='flex flex-col gap-4 rounded-xl border bg-card p-5'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <span className='flex items-center gap-2 font-semibold'><Gamepad2 className='size-5' /> {shortGameName(game.gameName)}</span>
        <span className='text-xs text-muted-foreground'>Atualizado em {new Date(game.updatedOnUtc).toLocaleString()}</span>
      </div>

      <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
        <Headline label='Tempo de jogo' value={formatPlayTime(game.playTimeSeconds)} />
        <Headline label='Dinheiro' value={`₽ ${game.money.toLocaleString()}`} />
        <Headline label='Pokédex: vistos' value={game.pokedexSeen.toLocaleString()} />
        <Headline label='Pokédex: capturados' value={game.pokedexOwned.toLocaleString()} />
      </div>

      <dl className='grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm min-[480px]:grid-cols-2 md:grid-cols-3'>
        {counters.map(([name, label]) => (
          <div key={name} className='flex min-w-0 justify-between gap-2'>
            <dt className='min-w-0 text-muted-foreground'>{label}</dt>
            <dd className='shrink-0 font-medium tabular-nums'>{game.counters[name].toLocaleString()}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function formatPlayTime (seconds: number) {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return `${hours}h ${String(minutes).padStart(2, '0')}min`
}
