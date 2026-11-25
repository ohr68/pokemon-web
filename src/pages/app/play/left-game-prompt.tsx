import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { PokemonMini } from '@/components/pokemon/pokemon-mini.tsx'
import { Button } from '@/components/ui/button.tsx'
import { redeliverLeftGame, removeLeftGame, type SyncResult } from '@/lib/gen3/save-sync.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { useGameConnection } from './game-connection-context.ts'
import { deliveriesQueryKey } from './save-query-keys.ts'

export interface LeftGamePromptProps {
  result: SyncResult
  onResolved: () => void
  // False for a game PokeHub can't put Pokémon into (a save it only reads).
  canRedeliver?: boolean
}

// Pokémon PokeHub has in the game that its save no longer holds: nothing changes until the
// player chooses what happens to them.
export function LeftGamePrompt ({ result, onResolved, canRedeliver = true }: LeftGamePromptProps) {
  const [isRemoving, setIsRemoving] = useState(false)
  const queryClient = useQueryClient()
  const game = useGameConnection()

  // For an older save restored here: the Pokémon goes back in line to enter the game.
  async function handleRedeliver () {
    setIsRemoving(true)

    try {
      await redeliverLeftGame(game, result.leftGame.map((p) => p.id), result.presentCatchKeys)
      toast.success('Pronto: eles estão na fila para voltar ao jogo.')
      onResolved()
      await queryClient.invalidateQueries({ queryKey: deliveriesQueryKey(game) })
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? 'Não foi possível colocá-los na fila.')
    } finally {
      setIsRemoving(false)
    }
  }

  async function handleRemove () {
    setIsRemoving(true)

    try {
      const removed = await removeLeftGame(game, result.presentCatchKeys)
      toast.success(`${removed} Pokémon removidos do PokeHub.`)
      onResolved()
    } catch (error) {
      toast.error(getProblem(error)?.detail ?? 'Não foi possível removê-los.')
    } finally {
      setIsRemoving(false)
    }
  }

  return (
    <div className='flex flex-col gap-3 rounded-lg border border-amber-500/40 bg-amber-500/5 p-3'>
      <p className='text-sm'>
        <strong>{result.leftGame.length}</strong> Pokémon sincronizados antes não estão mais no seu save do {game.name}
        (soltos, trocados no jogo, ou um save mais antigo foi restaurado). O que fazer com eles?
      </p>
      <div className='grid grid-cols-3 gap-2 sm:grid-cols-6'>
        {result.leftGame.map((p) => <PokemonMini key={p.id} {...p} />)}
      </div>
      <div className='flex flex-wrap gap-2'>
        {canRedeliver && <Button disabled={isRemoving} onClick={handleRedeliver}>Colocar de volta no jogo</Button>}
        <Button variant='destructive' disabled={isRemoving} onClick={handleRemove}>Remover do PokeHub</Button>
        <Button variant='outline' disabled={isRemoving} onClick={onResolved}>Manter</Button>
      </div>
    </div>
  )
}
