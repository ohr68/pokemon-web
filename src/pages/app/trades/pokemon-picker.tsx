import type { OwnedPokemon } from '@/@types/pokehub.ts'
import { PokemonMini } from '@/components/pokemon/pokemon-mini.tsx'
import { cn } from '@/lib/utils.ts'

interface PokemonPickerProps {
  title: string
  pokemon: OwnedPokemon[]
  selected: string | null
  onSelect: (pokemonId: string) => void
  empty: string
}

export function PokemonPicker ({ title, pokemon, selected, onSelect, empty }: PokemonPickerProps) {
  return (
    <div className='flex flex-col gap-2'>
      <h3 className='text-sm font-semibold text-muted-foreground'>{title}</h3>
      {pokemon.length === 0 && <p className='text-sm text-muted-foreground'>{empty}</p>}
      <div className='grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6'>
        {pokemon.map((p) => (
          <button
            key={p.id}
            type='button'
            aria-pressed={selected === p.id}
            onClick={() => onSelect(p.id)}
            className={cn(
              'rounded-lg border p-2 transition hover:bg-muted',
              selected === p.id && 'border-primary bg-muted ring-2 ring-primary'
            )}
          >
            <PokemonMini {...p} />
          </button>
        ))}
      </div>
    </div>
  )
}
