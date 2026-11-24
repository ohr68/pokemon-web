import type { RefObject } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getAwaitingDelivery, type DeliveryResult } from '@/lib/gen3/box-transfer.ts'
import { BoxPicker } from './box-picker.tsx'
import { useGameConnection } from './game-connection-context.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'
import { deliveriesQueryKey } from './save-query-keys.ts'
import { useBoxTransfer } from './use-box-transfer.ts'
import { WaitingPokemon } from './waiting-pokemon.tsx'

export interface PokemonTransferProps {
  emulator: RefObject<GbaEmulatorHandle | null>
  // What restarting the game would cost right now, while it's running.
  warning: { isRisky: boolean, text: string } | null
  // What the last delivery did; the save panel applies Pokémon and items together.
  delivery: DeliveryResult | null
  onCloseDelivery: () => void
}

// Lists the Pokémon waiting for the game and sends Pokémon from its PC boxes to the hub, like
// Pokémon HOME. Sending changes the save, so it's backed up on PokeHub before and after, and
// the game restarts from the changed save.
export function PokemonTransfer ({ emulator, warning, delivery, onCloseDelivery }: PokemonTransferProps) {
  const game = useGameConnection()
  const deliveries = useQuery({ queryKey: deliveriesQueryKey(game), queryFn: () => getAwaitingDelivery(game) })
  const { isWorking, boxes, chosen, toggle, handleReadBoxes, handleWithdraw } = useBoxTransfer(emulator)

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-col gap-1'>
        <h3 className='text-sm font-medium'>Mover Pokémon entre o PokeHub e o {game.name}</h3>
        <p className='text-xs text-muted-foreground'>
          Quem está no PokeHub entra no PC do jogo. Só Pokémon das caixas do PC saem do jogo. O save ganha um
          backup antes e depois de cada mudança.
        </p>
      </div>

      <WaitingPokemon waiting={deliveries.data ?? []} delivery={delivery} onCloseDelivery={onCloseDelivery} />

      <BoxPicker
        boxes={boxes}
        chosen={chosen}
        isWorking={isWorking}
        warning={warning}
        toggle={toggle}
        onReadBoxes={handleReadBoxes}
        onWithdraw={handleWithdraw}
      />
    </div>
  )
}
