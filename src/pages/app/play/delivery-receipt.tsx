import { CheckCircle2, X } from 'lucide-react'
import { type DeliveredPokemon } from '@/lib/gen3/firered-transfer.ts'
import { camelCase } from '@/lib/utils.ts'

// Where each Pokémon went: they arrive in the PC, never the party, so they're easy to miss.
export function DeliveryReceipt ({ delivered, onClose }: { delivered: DeliveredPokemon[], onClose: () => void }) {
  return (
    <div className='flex flex-col gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-3 text-sm'>
      <div className='flex items-start justify-between gap-2'>
        <span className='flex items-center gap-2 font-medium'>
          <CheckCircle2 className='size-4 shrink-0 text-emerald-500' /> Entregues no PC do jogo
        </span>
        <button type='button' aria-label='Fechar' onClick={onClose} className='text-muted-foreground hover:text-foreground'>
          <X className='size-4' />
        </button>
      </div>

      <ul className='flex flex-col gap-0.5'>
        {delivered.map((pokemon) => (
          <li key={pokemon.id}>
            <strong>{pokemon.nickname ?? camelCase(pokemon.speciesName)}</strong>: Caixa {pokemon.box}, linha{' '}
            {Math.ceil(pokemon.slot / 6)}, coluna {((pokemon.slot - 1) % 6) + 1}
          </li>
        ))}
      </ul>

      <p className='text-xs text-muted-foreground'>
        Para ver: escolha Continuar, vá a um Centro Pokémon e abra as caixas no PC. Eles não aparecem na sua equipe.
      </p>
      <p className='text-xs text-amber-600 dark:text-amber-400'>
        Salve no jogo para manter. Não carregue um estado rápido antigo: ele volta ao momento antes da entrega e o
        Pokémon some desta partida. Se joga no 3DS, a entrega só chega lá depois de exportar e injetar o save.
      </p>
    </div>
  )
}
