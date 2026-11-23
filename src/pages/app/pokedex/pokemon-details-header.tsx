import { ArrowLeftIcon } from 'lucide-react'
import type { fetchPokemonByName } from '@/api/fetch-pokemon-by-name.ts'
import type { fetchPokemonSpecies } from '@/api/fetch-pokemon-species.ts'
import { BackLink } from '@/components/back-link.tsx'
import { PokemonTypeBadge } from '@/components/pokemon/pokemon-type-badge.tsx'
import { camelCase, cn, getFormattedNumber } from '@/lib/utils.ts'

export interface PokemonDetailsHeaderProps {
  pokemon?: Awaited<ReturnType<typeof fetchPokemonByName>>
  species?: Awaited<ReturnType<typeof fetchPokemonSpecies>>
  types: string[]
}

export function PokemonDetailsHeader ({ pokemon, species, types }: PokemonDetailsHeaderProps) {
  // Like the games' special categories; most species have none.
  const category = species?.isMythical
    ? { label: 'Mythical', className: 'bg-fuchsia-600' }
    : species?.isLegendary
      ? { label: 'Legendary', className: 'bg-amber-500' }
      : species?.isBaby
        ? { label: 'Baby', className: 'bg-sky-500' }
        : null

  return (
    <div className='flex w-full items-center'>
      <BackLink to='/' aria-label='Voltar'>
        <ArrowLeftIcon />
      </BackLink>
      <div className='flex w-full flex-col items-center gap-2'>
        <div className='flex items-baseline gap-3'>
          <span className='font-semibold text-2xl'>{camelCase(pokemon?.name ?? 'Pokemon name')}</span>
          <span className='text-muted-foreground font-semibold'>{getFormattedNumber(pokemon?.id ?? null)}</span>
          {category && (
            <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold text-white', category.className)}>
              {category.label}
            </span>
          )}
        </div>
        <div className='flex'>
          {types.map((type) => (
            <PokemonTypeBadge key={type} type={type} />
          ))}
        </div>
      </div>
    </div>
  )
}
