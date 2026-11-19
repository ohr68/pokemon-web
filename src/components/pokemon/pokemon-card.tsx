import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.tsx'
import { camelCase, cn, getFormattedNumber } from '@/lib/utils.ts'
import { PokemonTypeBadge } from '@/components/pokemon/pokemon-type-badge.tsx'
import type { TypeSlot } from '@/@types/type-slote.ts'
import { AnimatedBorder } from '@/components/animated-border.tsx'
import { PokemonImage } from '@/components/pokemon/pokemon-image.tsx'
import { PokemonArtBackdrop } from '@/components/pokemon/pokemon-art-backdrop.tsx'
import { NavLink } from 'react-router-dom'
import { CaughtMark } from '@/components/pokemon/caught-mark.tsx'
import { getTypeStyle } from '@/lib/pokemon-types.ts'

export interface PokemonCardProps {
  id: number
  name: string
  imageUrl: string
  types: Array<TypeSlot>
  // Set for signed-in trainers who have caught this species.
  caught?: boolean
}

export function PokemonCard ({ id, name, imageUrl, types, caught = false }: PokemonCardProps) {
  return (
    <AnimatedBorder>
      <NavLink to={`/details/${name}`}>
        <Card key={id} className='border-0 rounded-lg bg-base cursor-pointer overflow-hidden pb-0'>
          <CardHeader className='flex flex-col justify-between space-y-0 pb-2'>
            <div className='flex flex-row items-center justify-between gap-2 w-full'>
              <CardTitle className='flex min-w-0 items-center gap-1.5 text-base font-semibold'>
                {caught && <CaughtMark />}
                <span className='truncate'>{camelCase(name)}</span>
              </CardTitle>
              <span className='shrink-0 whitespace-nowrap text-base font-semibold'>{getFormattedNumber(id)}</span>
            </div>
            <CardDescription className='flex flex-wrap gap-y-1'>
              {types.map((type) => (
                <PokemonTypeBadge key={type.slot} type={type.type.name} />
              ))}
            </CardDescription>
          </CardHeader>
          <CardContent
            className={cn('relative isolate overflow-hidden flex justify-center items-center bg-gradient-to-b border-0 rounded-md py-3',
              getTypeStyle(types[0]?.type.name).gradient)}
          >
            <PokemonArtBackdrop types={types.map(({ type }) => type.name)} />
            <PokemonImage imageUrl={imageUrl} pokemonName={name} />
          </CardContent>
        </Card>
      </NavLink>
    </AnimatedBorder>
  )
}
