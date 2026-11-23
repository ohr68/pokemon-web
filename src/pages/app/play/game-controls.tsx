import { useState, type RefObject } from 'react'
import { Expand, Gamepad2 } from 'lucide-react'
import { Button } from '@/components/ui/button.tsx'
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu.tsx'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'

export interface GameControlsProps {
  emulator: RefObject<GbaEmulatorHandle | null>
  canFullscreen: boolean
  onFullscreen: () => void
}

// Below the game: the keyboard controls and full screen.
export function GameControls ({ emulator, canFullscreen, onFullscreen }: GameControlsProps) {
  const [controls, setControls] = useState<Array<{ button: string, key: string }>>([])

  return (
    <footer className='flex items-center justify-between px-5 pb-4'>
      <DropdownMenu onOpenChange={(open) => { if (open) setControls(emulator.current?.getControls() ?? []) }}>
        <DropdownMenuTrigger asChild>
          <Button variant='ghost' className='gap-2'><Gamepad2 className='size-5' /> Controles</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='start' className='min-w-48'>
          <DropdownMenuLabel>Teclado</DropdownMenuLabel>
          {controls.length === 0 && <p className='px-2 pb-2 text-sm text-muted-foreground'>Inicie o jogo para ver os controles.</p>}
          <dl className='grid grid-cols-2 gap-x-4 gap-y-1 px-2 pb-2 text-sm'>
            {controls.map(({ button, key }) => (
              <div key={button} className='contents'>
                <dt className='text-muted-foreground'>{button}</dt>
                <dd className='font-mono font-semibold'>{key}</dd>
              </div>
            ))}
          </dl>
        </DropdownMenuContent>
      </DropdownMenu>
      <Button variant='ghost' className='gap-2' onClick={onFullscreen} disabled={!canFullscreen}>
        <Expand className='size-5' /> Tela cheia
      </Button>
    </footer>
  )
}
