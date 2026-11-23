import { PackageOpen } from 'lucide-react'
import { Button } from '@/components/ui/button.tsx'
import { RestartWarning } from './restart-warning.tsx'

export interface PendingBannerProps {
  pokemonCount: number
  itemCount: number
  isRunning: boolean
  isElsewhere: boolean
  isApplying: boolean
  warning: { isRisky: boolean, text: string } | null
  onApply: () => void
}

// What's waiting to enter the game, and what applying it now would cost.
export function PendingBanner ({ pokemonCount, itemCount, isRunning, isElsewhere, isApplying, warning, onApply }: PendingBannerProps) {
  return (
    <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-500/40 bg-sky-500/5 p-3'>
      <div className='flex min-w-48 flex-1 items-start gap-2 text-sm'>
        <PackageOpen className='mt-0.5 size-4 shrink-0 text-sky-600 dark:text-sky-400' />
        <div className='flex flex-col gap-0.5'>
          <p><strong>{describeWaiting(pokemonCount, itemCount)}</strong> para entrar no jogo.</p>
          {isRunning
            ? warning && <RestartWarning {...warning} />
            : <p className='text-xs text-muted-foreground'>{isElsewhere ? 'Aplique na aba onde o jogo está aberto.' : 'Entram sozinhos quando você iniciar o jogo.'}</p>}
        </div>
      </div>

      {isRunning && (
        <Button size='sm' disabled={isApplying} onClick={onApply}>
          {isApplying ? 'Aplicando...' : 'Aplicar e reiniciar'}
        </Button>
      )}
    </div>
  )
}

function describeWaiting (pokemon: number, items: number) {
  const parts = [
    pokemon > 0 ? `${pokemon} Pokémon` : '',
    items > 0 ? `${items} ${items === 1 ? 'compra' : 'compras'}` : ''
  ]

  return `${parts.filter(Boolean).join(' e ')} aguardando`
}
