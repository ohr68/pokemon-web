import type { OwnedPokemon, Save } from '@/@types/pokehub.ts'
import { PokemonTypeBadge } from '@/components/pokemon/pokemon-type-badge.tsx'
import { camelCase } from '@/lib/utils.ts'
import { MovePokemonMenu } from './move-pokemon-menu.tsx'
import { NicknameEditor } from './nickname-editor.tsx'
import { OwnedPokemonArt } from './owned-pokemon-art.tsx'
import { ReleasePokemonButton } from './release-pokemon-button.tsx'
import { shortGameName } from '@/lib/game-names.ts'

export interface OwnedPokemonCardProps {
  pokemon: OwnedPokemon
  // The trainer's game saves, as places to move the Pokémon to.
  saves: Save[]
}

export function OwnedPokemonCard ({ pokemon, saves }: OwnedPokemonCardProps) {
  const speciesName = camelCase(pokemon.speciesName)
  const types = [pokemon.primaryType, pokemon.secondaryType].filter((type): type is string => type !== null)
  const isInHub = pokemon.saveId === null

  return (
    <div className='flex flex-col overflow-hidden rounded-xl border bg-card'>
      <OwnedPokemonArt pokemon={pokemon} speciesName={speciesName} types={types} />

      <div className='flex flex-col gap-3 p-4'>
        <NicknameEditor pokemon={pokemon} speciesName={speciesName} />

        <div className='flex flex-wrap items-center gap-y-1'>
          {types.map((type) => <PokemonTypeBadge key={type} type={type} />)}
        </div>

        <div className='flex items-center justify-between text-sm text-muted-foreground'>
          <span>Lv. <span className='font-semibold text-foreground'>{pokemon.level}</span></span>
          {/* The origin belongs to the original trainer; a received Pokémon reads as traded. */}
          <span>{pokemon.isOriginalTrainer ? pokemon.origin : 'Traded'}</span>
        </div>

        <MovePokemonMenu pokemon={pokemon} speciesName={speciesName} saves={saves} />

        {!isInHub && (
          <p className='text-xs text-muted-foreground'>
            {pokemon.isAwaitingDelivery
              ? `Waiting to go into ${shortGameName(pokemon.gameName ?? '')}: open the game to receive it, or move it back to the hub.`
              : `In ${shortGameName(pokemon.gameName ?? '')}: release it there, or send it to the hub from inside the game to trade it.`}
          </p>
        )}

        {isInHub && <ReleasePokemonButton pokemon={pokemon} speciesName={speciesName} />}
      </div>
    </div>
  )
}
