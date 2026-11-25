import { useState } from 'react'
import { Maximize2 } from 'lucide-react'
import type { Trainer } from '@/@types/pokehub.ts'
import { TrainerAvatar } from '@/components/account/trainer-avatar.tsx'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog.tsx'
import { homeSprite } from '@/lib/sprites.ts'

export interface TrainerPhotoProps {
  trainer?: Trainer
  name: string
}

// The trainer's picture, which opens full screen. Before they pick a Pokémon it's their
// initial, with nothing to enlarge.
export function TrainerPhoto ({ trainer, name }: TrainerPhotoProps) {
  const [isOpen, setIsOpen] = useState(false)
  const speciesId = trainer?.avatarSpeciesId

  if (!speciesId) return <TrainerAvatar trainer={trainer} name={name} className='size-16 text-2xl' />

  const isShiny = trainer?.avatarIsShiny ?? false

  return (
    <>
      <button
        type='button'
        onClick={() => setIsOpen(true)}
        aria-label={`Ver a foto de ${name} em tela cheia`}
        className='group relative shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
      >
        <TrainerAvatar trainer={trainer} name={name} className='size-16 text-2xl shadow-lg shadow-primary/30 transition group-hover:brightness-75' />
        <Maximize2 className='absolute inset-0 m-auto size-5 text-white opacity-0 drop-shadow transition group-hover:opacity-100 group-focus-visible:opacity-100' />
      </button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className='inset-0 left-0 top-0 h-dvh max-h-none w-full max-w-none translate-x-0 translate-y-0 items-center justify-center gap-6 rounded-none border-0 bg-black/90 p-6 text-white [&>button]:right-6 [&>button]:top-6 [&>button]:text-white/70 [&>button]:hover:text-white [&>button_svg]:size-6'>
          <DialogTitle className='pr-0 text-center text-xl text-white'>{name}</DialogTitle>
          <DialogDescription className='sr-only'>A foto de {name} em tela cheia.</DialogDescription>
          <img
            src={homeSprite(speciesId, isShiny)}
            alt=''
            className='aspect-square w-full max-w-[min(80vh,80vw)] object-contain drop-shadow-2xl'
          />
        </DialogContent>
      </Dialog>
    </>
  )
}
