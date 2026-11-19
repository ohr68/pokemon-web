import type { Pokemon } from '@/@types/pokemon.ts'
import type { FetchSpeciesResponse } from '@/api/fetch-pokemon-species.ts'
import { camelCase } from '@/lib/utils.ts'

export interface PokemonAboutProps {
  pokemon: Pokemon
  species?: FetchSpeciesResponse
}

// Pokédex text comes with form feeds and hard line breaks from the original game boxes.
function cleanFlavorText (text: string) {
  return text.replace(/[\f\n\r]+/g, ' ').replace(/\s+/g, ' ').trim()
}

function formatName (name: string) {
  return name.split('-').map(camelCase).join(' ')
}

export function PokemonAbout ({ pokemon, species }: PokemonAboutProps) {
  const genus = species?.genera.find(({ language }) => language.name === 'en')?.genus
  const flavorText = species?.flavorTextEntries.find(({ language }) => language.name === 'en')?.flavorText

  return (
    <div className='flex flex-col gap-4'>
      {genus && <span className='text-sm font-semibold text-muted-foreground'>{genus}</span>}
      {flavorText && <p className='text-balance'>{cleanFlavorText(flavorText)}</p>}

      <dl className='grid grid-cols-2 gap-3 sm:grid-cols-3'>
        <div className='rounded-lg bg-muted px-3 py-2'>
          <dt className='text-xs text-muted-foreground'>Height</dt>
          {/* the API uses decimeters and hectograms */}
          <dd className='font-semibold'>{(pokemon.height / 10).toFixed(1)} m</dd>
        </div>
        <div className='rounded-lg bg-muted px-3 py-2'>
          <dt className='text-xs text-muted-foreground'>Weight</dt>
          <dd className='font-semibold'>{(pokemon.weight / 10).toFixed(1)} kg</dd>
        </div>
        <div className='col-span-2 rounded-lg bg-muted px-3 py-2 sm:col-span-1'>
          <dt className='text-xs text-muted-foreground'>Abilities</dt>
          <dd className='font-semibold'>
            {pokemon.abilities.map(({ ability, isHidden }, index) => (
              <span key={ability.name}>
                {index > 0 && ', '}
                {formatName(ability.name)}
                {isHidden && <span className='text-xs font-normal text-muted-foreground'> (hidden)</span>}
              </span>
            ))}
          </dd>
        </div>
      </dl>
    </div>
  )
}
