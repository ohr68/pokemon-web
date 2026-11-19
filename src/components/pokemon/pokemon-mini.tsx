import { Sparkles } from 'lucide-react'
import { homeSprite } from '@/lib/sprites.ts'
import { camelCase, cn } from '@/lib/utils.ts'

export interface PokemonMiniProps {
  speciesId: number
  speciesName: string
  nickname?: string | null
  level: number
  isShiny: boolean
  className?: string
}

// Compact sprite + name + level, for pickers and trade cards.
export function PokemonMini ({ speciesId, speciesName, nickname, level, isShiny, className }: PokemonMiniProps) {
  const name = camelCase(speciesName)

  return (
    <div className={cn('flex min-w-0 flex-col items-center gap-1 text-center', className)}>
      <div className='relative'>
        <img src={homeSprite(speciesId, isShiny)} alt={name} loading='lazy' className='size-16 object-contain drop-shadow sm:size-20' />
        {isShiny && <Sparkles className='absolute -right-1 top-0 size-4 text-yellow-400' aria-label='Shiny' />}
      </div>
      <span className='max-w-full truncate text-sm font-semibold'>{nickname ?? name}</span>
      <span className='text-xs text-muted-foreground'>
        {nickname ? `${name} · ` : ''}Lv. {level}
      </span>
    </div>
  )
}
