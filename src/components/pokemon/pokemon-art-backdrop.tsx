import { cn } from '@/lib/utils.ts'
import { getTypeStyle } from '@/lib/pokemon-types.ts'
import { PokemonTypePattern } from '@/components/pokemon/pokemon-type-pattern.tsx'

export interface PokemonArtBackdropProps {
  types: Array<string>
  size?: 'card' | 'details'
}

// SVG patterns can't be sized with CSS breakpoints, so the details size renders
// a small pattern for phones and a large one from `sm` up, and shows one of them.
const patterns = {
  card: [{ scale: 1, className: '' }],
  details: [
    { scale: 1, className: 'sm:hidden' },
    { scale: 2, className: 'hidden sm:block' }
  ]
}

// Decorative layers behind the Pokémon art: the type pattern and a type-colored glow.
// The parent needs `relative isolate overflow-hidden` so these sit between its background and the image.
export function PokemonArtBackdrop ({ types, size = 'card' }: PokemonArtBackdropProps) {
  const primary = getTypeStyle(types[0])

  return (
    <div aria-hidden className='pointer-events-none absolute inset-0 -z-10'>
      {patterns[size].map(({ scale, className }) => (
        <PokemonTypePattern
          key={scale}
          types={types}
          scale={scale}
          className={cn('opacity-60', className)}
        />
      ))}

      <div
        className={cn('absolute inset-0 bg-radial from-current/50 to-transparent to-65%', primary.iconColor)}
      />
    </div>
  )
}
