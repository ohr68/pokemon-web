import type { LucideProps } from 'lucide-react'
import { cn } from '@/lib/utils.ts'
import { pokemonTypes } from '@/lib/pokemon-types.ts'

export interface PokemonTypeIconProps extends LucideProps {
  type?: string
}

export function PokemonTypeIcon ({ type, className, ...props }: PokemonTypeIconProps) {
  if (!type) return null

  const Icon = pokemonTypes[type]?.icon

  if (!Icon) return null

  return <Icon className={cn('h-4 w-4', className)} {...props} />
}
