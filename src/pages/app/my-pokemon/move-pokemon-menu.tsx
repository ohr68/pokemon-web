import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowRightLeft, Gamepad2, House } from 'lucide-react'
import { toast } from 'sonner'
import type { OwnedPokemon, Save } from '@/@types/pokehub.ts'
import { movePokemon } from '@/api/pokehub/trainer.ts'
import { Button } from '@/components/ui/button.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu.tsx'
import { getProblem } from '@/lib/pokehub-api.ts'

export interface MovePokemonMenuProps {
  pokemon: OwnedPokemon
  speciesName: string
  saves: Save[]
}

// Moves go hub to game or game to hub; between games, through the hub.
export function MovePokemonMenu ({ pokemon, speciesName, saves }: MovePokemonMenuProps) {
  const queryClient = useQueryClient()
  const isInHub = pokemon.saveId === null

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['pokehub', 'me'] })

  const move = useMutation({
    mutationFn: movePokemon,
    onSuccess: async (_, { saveId }) => {
      const destination = saveId === null ? 'the hub' : saves.find((s) => s.id === saveId)?.gameName
      toast.success(`${pokemon.nickname ?? speciesName} moved to ${destination}.`)
      await refresh()
    },
    onError: (error) => toast.error(getProblem(error)?.detail ?? 'Could not move this Pokémon.')
  })

  if (!((!isInHub && !pokemon.isInsideGame) || (isInHub && saves.length > 0))) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant='outline' disabled={move.isPending}>
          <ArrowRightLeft className='size-4' /> Move
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel>Move {pokemon.nickname ?? speciesName} to</DropdownMenuLabel>
        {isInHub
          ? saves.map((save) => (
            <DropdownMenuItem key={save.id} onClick={() => move.mutate({ pokemonId: pokemon.id, saveId: save.id })}>
              <Gamepad2 className='size-4' /> {save.gameName}
            </DropdownMenuItem>
          ))
          : (
            <DropdownMenuItem onClick={() => move.mutate({ pokemonId: pokemon.id, saveId: null })}>
              <House className='size-4' /> PokeHub hub
            </DropdownMenuItem>
            )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
