import type { ReactNode } from 'react'
import { Sparkles } from 'lucide-react'
import type { fetchPokemonByName } from '@/api/fetch-pokemon-by-name.ts'
import { PokemonArtBackdrop } from '@/components/pokemon/pokemon-art-backdrop.tsx'
import { getTypeStyle } from '@/lib/pokemon-types.ts'
import { cn } from '@/lib/utils.ts'

export interface PokemonDetailsArtProps {
  pokemon?: Awaited<ReturnType<typeof fetchPokemonByName>>
  types: string[]
  isShiny: boolean
  onShinyChange: (isShiny: boolean) => void
  // Shown over the art's corner on larger screens.
  evolution: ReactNode
}

export function PokemonDetailsArt ({ pokemon, types, isShiny, onShinyChange, evolution }: PokemonDetailsArtProps) {
  const art = pokemon?.sprites.other
  const normalArt = art?.home.frontDefault ?? art?.officialArtwork?.frontDefault
  const shinyArt = art?.home.frontShiny ?? art?.officialArtwork?.frontShiny

  return (
    <div
      className={cn('relative isolate overflow-hidden flex w-full aspect-4/3 max-h-[36rem] justify-center items-center bg-gradient-to-b border-0 rounded-md',
        getTypeStyle(types[0]).gradient)}
    >
      <PokemonArtBackdrop types={types} size='details' />
      {shinyArt && (
        <button
          type='button'
          aria-pressed={isShiny}
          onClick={() => onShinyChange(!isShiny)}
          className={cn(
            'absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold shadow-md ring-1 transition-colors',
            isShiny ? 'bg-yellow-400 text-black ring-yellow-300' : 'bg-black/40 text-white ring-white/20 hover:bg-black/55'
          )}
        >
          <Sparkles className='size-3.5' />
          Shiny
        </button>
      )}
      <img
        src={isShiny && shinyArt ? shinyArt : normalArt}
        // On larger screens the art moves up and shrinks to stay clear of the evolution panel.
        className='h-4/5 w-4/5 object-contain drop-shadow-lg md:h-[62%] md:-translate-y-[14%]'
        alt={pokemon?.name}
      />
      {pokemon && (
        <div className='dark absolute bottom-3 right-3 hidden max-w-[calc(100%-1.5rem)] rounded-xl bg-black/45 p-3 backdrop-blur-sm text-foreground shadow-xl ring-1 ring-white/10 md:block'>
          {evolution}
        </div>
      )}
    </div>
  )
}
