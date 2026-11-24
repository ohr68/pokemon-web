import type { ReactNode } from 'react'
import type { GameDexFilter } from '@/hooks/use-game-dex-filter.ts'
import { cn } from '@/lib/utils.ts'
import { PokedexSearch } from './pokedex-search.tsx'

export interface GameDexFiltersProps {
  filter: GameDexFilter
  // How many Pokémon the screen is showing.
  total?: number
}

// Filters by game (its own Pokédex, or everything its National Pokédex can hold), and finds a
// Pokémon by name or number.
export function GameDexFilters ({ filter, total }: GameDexFiltersProps) {
  const { games, selected, isNational, search, setGame, setNational, setSearch } = filter
  const generations = [...new Set(games.map((game) => game.generation))]
  const hasNational = selected?.nationalCount != null && selected.nationalCount !== selected.speciesCount

  return (
    <div className='flex flex-col gap-2'>
      <div className='flex flex-wrap items-center gap-3'>
        <PokedexSearch value={search} onChange={setSearch} />

        <label className='flex w-full min-w-0 items-center gap-2 text-sm font-medium sm:w-auto'>
          <span className='shrink-0'>Jogo</span>
          <select
            value={selected?.slug ?? ''}
            onChange={(event) => setGame(event.target.value || null)}
            className='h-9 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm font-normal sm:w-72'
          >
            <option value=''>Todos os Pokémon</option>
            {generations.map((generation) => (
              <optgroup key={generation} label={`Geração ${generation}`}>
                {games.filter((game) => game.generation === generation).map((game) => (
                  <option key={game.slug} value={game.slug}>{game.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        {hasNational && (
          <div role='group' aria-label='Pokédex do jogo' className='inline-flex rounded-md border p-0.5 text-sm'>
            <DexButton isActive={!isNational} onClick={() => setNational(false)}>
              Regional ({selected.speciesCount})
            </DexButton>
            <DexButton isActive={isNational} onClick={() => setNational(true)}>
              Nacional ({selected.nationalCount})
            </DexButton>
          </div>
        )}

        {total !== undefined && <span className='text-sm text-muted-foreground sm:ml-auto'>{total} Pokémon</span>}
      </div>

      {selected && hasNational && (
        <p className='text-xs text-muted-foreground'>
          {isNational
            ? `Todos os Pokémon que ${selected.name} pode ter depois de liberar a Pokédex Nacional.`
            : `A Pokédex regional de ${selected.name}, na ordem do jogo.`}
        </p>
      )}
    </div>
  )
}

function DexButton ({ isActive, onClick, children }: { isActive: boolean, onClick: () => void, children: ReactNode }) {
  return (
    <button
      type='button'
      aria-pressed={isActive}
      onClick={onClick}
      className={cn('rounded px-2.5 py-1 font-medium transition-colors', isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
    >
      {children}
    </button>
  )
}
