import { ArrowUpFromLine } from 'lucide-react'
import { PokemonMini } from '@/components/pokemon/pokemon-mini.tsx'
import { Button } from '@/components/ui/button.tsx'
import { cn } from '@/lib/utils.ts'
import { RestartWarning } from './restart-warning.tsx'
import type { BoxPokemonChoice } from './use-box-transfer.ts'

export interface BoxPickerProps {
  boxes: BoxPokemonChoice[] | null
  chosen: Set<string>
  isWorking: boolean
  // What restarting the game would cost right now, while it's running.
  warning: { isRisky: boolean, text: string } | null
  toggle: (catchKey: string) => void
  onReadBoxes: () => void
  onWithdraw: () => void
}

// Picks Pokémon from the game's PC boxes to send to the hub.
export function BoxPicker ({ boxes, chosen, isWorking, warning, toggle, onReadBoxes, onWithdraw }: BoxPickerProps) {
  return (
    <div className='flex flex-col gap-2 border-t pt-3'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <span className='text-sm'>Enviar Pokémon das caixas do PC para o hub</span>
        <div className='flex flex-wrap gap-2'>
          <Button size='sm' variant='outline' disabled={isWorking} onClick={onReadBoxes}>
            <ArrowUpFromLine className='size-4' /> {boxes ? 'Ler as caixas de novo' : 'Escolher no meu PC'}
          </Button>
          {boxes && (
            <Button size='sm' disabled={isWorking || chosen.size === 0} onClick={onWithdraw}>
              Enviar {chosen.size} ao PokeHub
            </Button>
          )}
        </div>
      </div>

      {boxes && boxes.length > 0 && warning && <RestartWarning {...warning} />}

      {boxes?.length === 0 && <p className='text-sm text-muted-foreground'>Suas caixas do PC estão vazias.</p>}

      {boxes && boxes.length > 0 && (
        <div className='grid max-h-96 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-6'>
          {boxes.map((p) => (
            <button
              key={p.catchKey}
              type='button'
              aria-pressed={chosen.has(p.catchKey)}
              onClick={() => toggle(p.catchKey)}
              className={cn(
                'flex flex-col items-center rounded-lg border p-1 transition-colors',
                chosen.has(p.catchKey) ? 'border-primary bg-primary/10' : 'border-transparent hover:bg-muted'
              )}
            >
              <PokemonMini {...p} />
              <span className='text-[10px] text-muted-foreground'>Caixa {p.box} · {p.slot}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
