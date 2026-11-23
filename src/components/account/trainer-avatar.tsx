import type { Trainer } from '@/@types/pokehub.ts'
import { homeSprite } from '@/lib/sprites.ts'
import { cn } from '@/lib/utils.ts'

export interface TrainerAvatarProps {
  trainer?: Trainer
  // Shown as an initial until the trainer picks a Pokémon.
  name: string
  className?: string
}

export function TrainerAvatar ({ trainer, name, className }: TrainerAvatarProps) {
  const speciesId = trainer?.avatarSpeciesId

  return (
    <span className={cn('flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted font-bold text-muted-foreground ring-2 ring-primary/70', className)}>
      {speciesId
        ? <img src={homeSprite(speciesId, trainer?.avatarIsShiny ?? false)} alt='' className='size-full scale-110 object-contain' />
        : <span aria-hidden>{name.charAt(0).toUpperCase()}</span>}
    </span>
  )
}
