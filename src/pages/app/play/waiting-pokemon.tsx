import { PokemonMini } from '@/components/pokemon/pokemon-mini.tsx'
import type { AwaitingDelivery, DeliveryResult } from '@/lib/gen3/box-transfer.ts'
import { DeliveryReceipt } from './delivery-receipt.tsx'
import { useGameConnection } from './game-connection-context.ts'

export interface WaitingPokemonProps {
  waiting: AwaitingDelivery[]
  // What the last delivery did; the save panel applies Pokémon and items together.
  delivery: DeliveryResult | null
  onCloseDelivery: () => void
}

// The Pokémon on their way into the game, and where the last delivery put them.
export function WaitingPokemon ({ waiting, delivery, onCloseDelivery }: WaitingPokemonProps) {
  const game = useGameConnection()
  return (
    <div className='flex flex-col gap-2'>
      <span className='text-sm'>
        <strong>{waiting.length}</strong> Pokémon aguardando para entrar no {game.name}
      </span>

      {waiting.length > 0 && (
        <div className='grid grid-cols-3 gap-2 sm:grid-cols-6'>
          {waiting.map((p) => <PokemonMini key={p.id} {...p} />)}
        </div>
      )}

      {delivery && delivery.delivered.length > 0 && (
        <DeliveryReceipt delivered={delivery.delivered} onClose={onCloseDelivery} />
      )}

      {delivery && delivery.notDelivered.length > 0 && (
        <ul className='text-xs text-amber-600 dark:text-amber-400'>
          {delivery.notDelivered.map(({ pokemon, reason }) => (
            <li key={pokemon.id}>
              {pokemon.nickname ?? pokemon.speciesName}: {reason}. Devolva ao hub em Meus Pokémons.
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
