import { useId } from 'react'
import { cn } from '@/lib/utils.ts'
import { getTypeStyle } from '@/lib/pokemon-types.ts'

export interface PokemonTypePatternProps {
  types: Array<string>
  // multiplies the tile, icon size and stroke together; use > 1 on larger areas
  scale?: number
  className?: string
}

const TILE = 40
const ICON = 14

// Tiles the type icons across the parent as a background watermark.
// One <pattern> per card keeps the DOM small, no matter how many icons repeat.
export function PokemonTypePattern ({ types, scale = 1, className }: PokemonTypePatternProps) {
  const id = useId()

  const [primary, secondary = primary] = types.map(getTypeStyle)
  if (!primary) return null

  const PrimaryIcon = primary.icon
  const SecondaryIcon = secondary.icon

  return (
    <svg aria-hidden className={cn('pointer-events-none absolute inset-0 -z-10 size-full', className)}>
      <defs>
        <pattern
          id={id}
          width={TILE}
          height={TILE}
          patternUnits='userSpaceOnUse'
          patternTransform={`rotate(-20) scale(${scale})`}
        >
          <PrimaryIcon
            x={(TILE / 2 - ICON) / 2}
            y={(TILE / 2 - ICON) / 2}
            size={ICON}
            className={primary.patternColor ?? primary.iconColor}
          />
          <SecondaryIcon
            x={TILE / 2 + (TILE / 2 - ICON) / 2}
            y={TILE / 2 + (TILE / 2 - ICON) / 2}
            size={ICON}
            className={primary.patternColor ? secondary.patternColor ?? secondary.iconColor : secondary.iconColor}
          />
        </pattern>
      </defs>
      <rect width='100%' height='100%' fill={`url(#${id})`} />
    </svg>
  )
}
