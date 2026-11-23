import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check, Pencil, X } from 'lucide-react'
import { toast } from 'sonner'
import type { OwnedPokemon } from '@/@types/pokehub.ts'
import { renamePokemon } from '@/api/pokehub/trainer.ts'
import { Button } from '@/components/ui/button.tsx'
import { Input } from '@/components/ui/input.tsx'
import { getProblem } from '@/lib/pokehub-api.ts'

// Same limit as the main-series games and the backend.
const MAX_NICKNAME_LENGTH = 12

export function NicknameEditor ({ pokemon, speciesName }: { pokemon: OwnedPokemon, speciesName: string }) {
  const queryClient = useQueryClient()
  const [isRenaming, setIsRenaming] = useState(false)
  const [nickname, setNickname] = useState(pokemon.nickname ?? '')

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['pokehub', 'me'] })

  const rename = useMutation({
    mutationFn: renamePokemon,
    onSuccess: async () => {
      setIsRenaming(false)
      await refresh()
    },
    onError: (error) => toast.error(getProblem(error)?.detail ?? 'Could not rename this Pokémon.')
  })

  if (isRenaming) {
    return (
      <form
        className='flex items-center gap-2'
        onSubmit={(event) => {
          event.preventDefault()
          rename.mutate({ pokemonId: pokemon.id, nickname: nickname.trim() || null })
        }}
      >
        <Input
          autoFocus
          value={nickname}
          maxLength={MAX_NICKNAME_LENGTH}
          placeholder={speciesName}
          onChange={(event) => setNickname(event.target.value)}
          aria-label='Nickname'
        />
        <Button type='submit' size='icon' disabled={rename.isPending} aria-label='Save nickname'>
          <Check className='size-4' />
        </Button>
        <Button type='button' size='icon' variant='ghost' onClick={() => setIsRenaming(false)} aria-label='Cancel'>
          <X className='size-4' />
        </Button>
      </form>
    )
  }

  return (
    <div className='flex items-center justify-between gap-2'>
      <div className='flex min-w-0 flex-col'>
        <span className='truncate font-semibold'>{pokemon.nickname ?? speciesName}</span>
        {pokemon.nickname && <span className='text-xs text-muted-foreground'>{speciesName}</span>}
      </div>
      <Button size='icon' variant='ghost' onClick={() => setIsRenaming(true)} aria-label='Rename'>
        <Pencil className='size-4' />
      </Button>
    </div>
  )
}
