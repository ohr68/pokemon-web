import { Link } from 'react-router-dom'
import { Gamepad2, House, Sparkles } from 'lucide-react'
import type { OwnedPokemon } from '@/@types/pokehub.ts'
import { PokemonArtBackdrop } from '@/components/pokemon/pokemon-art-backdrop.tsx'
import { getTypeStyle } from '@/lib/pokemon-types.ts'
import { homeSprite } from '@/lib/sprites.ts'
import { cn } from '@/lib/utils.ts'
import { shortGameName } from '@/lib/game-names.ts'

export interface OwnedPokemonArtProps {
  pokemon: OwnedPokemon
  speciesName: string
  types: string[]
}

// The card's art, which opens the Pokémon's page, with where it is and whether it's shiny.
export function OwnedPokemonArt ({ pokemon, speciesName, types }: OwnedPokemonArtProps) {
  const isInHub = pokemon.saveId === null

  return (
    <Link
      to={`/my-pokemon/${pokemon.id}`}
      className={cn(
        'relative isolate flex aspect-4/3 items-center justify-center overflow-hidden bg-gradient-to-b',
        getTypeStyle(pokemon.primaryType).gradient
      )}
    >
      <PokemonArtBackdrop types={types} />
      <img
        src={homeSprite(pokemon.speciesId, pokemon.isShiny)}
        alt={speciesName}
        loading='lazy'
        className='h-4/5 w-4/5 object-contain drop-shadow-lg'
      />
      {/* One row, so a long game name shrinks and cuts off instead of running under the badge. */}
      <div className='absolute inset-x-2 top-2 flex items-start justify-between gap-2'>
        <span className='flex min-w-0 items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 text-xs font-semibold text-white'>
          {isInHub ? <House className='size-3 shrink-0' /> : <Gamepad2 className='size-3 shrink-0' />}
          <span className='truncate'>
            {isInHub ? 'Hub' : shortGameName(pokemon.gameName ?? '')}
            {pokemon.isAwaitingDelivery && ' · waiting'}
          </span>
        </span>
        {pokemon.isShiny && (
          <span className='flex shrink-0 items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 text-xs font-semibold text-yellow-300'>
            <Sparkles className='size-3' /> Shiny
          </span>
        )}
      </div>
    </Link>
  )
}
