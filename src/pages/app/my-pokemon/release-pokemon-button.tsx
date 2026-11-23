import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { OwnedPokemon } from '@/@types/pokehub.ts'
import { releasePokemon } from '@/api/pokehub/trainer.ts'
import { Button } from '@/components/ui/button.tsx'
import { getProblem } from '@/lib/pokehub-api.ts'

// Releasing is permanent, so it asks first.
export function ReleasePokemonButton ({ pokemon, speciesName }: { pokemon: OwnedPokemon, speciesName: string }) {
  const queryClient = useQueryClient()
  const [confirmRelease, setConfirmRelease] = useState(false)

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['pokehub', 'me'] })

  const release = useMutation({
    mutationFn: releasePokemon,
    onSuccess: async () => {
      toast.success(`${pokemon.nickname ?? speciesName} was released. Bye!`)
      await refresh()
    },
    onError: (error) => toast.error(getProblem(error)?.detail ?? 'Could not release this Pokémon.')
  })

  if (confirmRelease) {
    return (
      <div className='flex gap-2'>
        <Button
          variant='destructive'
          className='flex-1'
          disabled={release.isPending}
          onClick={() => release.mutate({ pokemonId: pokemon.id })}
        >
          Release for good
        </Button>
        <Button variant='outline' onClick={() => setConfirmRelease(false)}>Keep</Button>
      </div>
    )
  }

  return <Button variant='outline' onClick={() => setConfirmRelease(true)}>Release</Button>
}
