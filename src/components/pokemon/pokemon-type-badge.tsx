import { Badge } from '@/components/ui/badge.tsx'
import { camelCase, cn } from '@/lib/utils.ts'
import { PokemonTypeIcon } from '@/components/pokemon/pokemon-type-icon.tsx'
import { getTypeStyle } from '@/lib/pokemon-types.ts'

export interface PokemonTypeBadgeProps {
  type?: string
}

export function PokemonTypeBadge ({ type }: PokemonTypeBadgeProps) {
  return (
    <Badge
      variant='secondary'
      className={cn('text-white mr-2', getTypeStyle(type).badge)}
    >
      <PokemonTypeIcon type={type} />
      {camelCase(type ?? 'No type')}
    </Badge>
  )
}
