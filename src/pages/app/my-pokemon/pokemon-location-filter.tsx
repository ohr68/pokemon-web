import { Gamepad2, House, Layers } from 'lucide-react'
import { cn } from '@/lib/utils.ts'
import type { PokemonLocationOption } from './use-pokemon-location-filter.ts'

export interface PokemonLocationFilterProps {
  options: PokemonLocationOption[]
  selected: PokemonLocationOption
  onSelect: (value: string | null) => void
}

// One choice per place the trainer's Pokémon can be; a new game appears here by itself.
export function PokemonLocationFilter ({ options, selected, onSelect }: PokemonLocationFilterProps) {
  return (
    <div role='group' aria-label='Onde estão seus Pokémon' className='flex flex-wrap gap-2'>
      {options.map((option) => {
        const Icon = option.value === null ? Layers : option.value === 'hub' ? House : Gamepad2
        const isActive = option.value === selected.value

        return (
          <button
            key={option.value ?? 'all'}
            type='button'
            aria-pressed={isActive}
            onClick={() => onSelect(option.value)}
            className={cn(
              'flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
              isActive ? 'border-primary bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Icon className='size-4 shrink-0' />
            <span className='truncate'>{option.label}</span>
            <span className='shrink-0 text-xs tabular-nums opacity-80'>{option.count}</span>
          </button>
        )
      })}
    </div>
  )
}
