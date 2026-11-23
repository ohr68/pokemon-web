import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { Trainer } from '@/@types/pokehub.ts'
import { fetchMyPokemon, setMyAvatar } from '@/api/pokehub/trainer.ts'
import { PokemonMini } from '@/components/pokemon/pokemon-mini.tsx'
import { Button } from '@/components/ui/button.tsx'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog.tsx'
import { getProblem } from '@/lib/pokehub-api.ts'
import { cn } from '@/lib/utils.ts'

export interface AvatarPickerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  trainer?: Trainer
}

// Picks one of the trainer's own Pokémon as their picture.
export function AvatarPickerDialog ({ open, onOpenChange, trainer }: AvatarPickerDialogProps) {
  const queryClient = useQueryClient()
  const pokemon = useQuery({ queryKey: ['pokehub', 'me', 'pokemon'], queryFn: fetchMyPokemon, enabled: open })

  const setAvatar = useMutation({
    mutationFn: setMyAvatar,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['pokehub', 'me', 'trainer'] })
      onOpenChange(false)
    },
    onError: (error) => toast.error(getProblem(error)?.detail ?? 'Não foi possível trocar a foto.')
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Foto de perfil</DialogTitle>
        <DialogDescription>Escolha um dos seus Pokémon. A foto acompanha ele se evoluir.</DialogDescription>

        {pokemon.isPending && <p className='text-sm text-muted-foreground'>Carregando...</p>}
        {pokemon.isError && <p className='text-sm text-red-500'>Não foi possível carregar seus Pokémon.</p>}
        {pokemon.data?.length === 0 && <p className='text-sm text-muted-foreground'>Você ainda não tem Pokémon.</p>}

        <div className='grid grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4'>
          {pokemon.data?.map((p) => (
            <button
              key={p.id}
              type='button'
              aria-pressed={trainer?.avatarPokemonId === p.id}
              disabled={setAvatar.isPending}
              onClick={() => setAvatar.mutate(p.id)}
              className={cn(
                'flex flex-col items-center rounded-lg border p-1 transition-colors',
                trainer?.avatarPokemonId === p.id ? 'border-primary bg-primary/10' : 'border-transparent hover:bg-muted'
              )}
            >
              <PokemonMini {...p} />
            </button>
          ))}
        </div>

        {trainer?.avatarPokemonId && (
          <Button variant='ghost' className='self-start' disabled={setAvatar.isPending} onClick={() => setAvatar.mutate(null)}>
            Remover foto
          </Button>
        )}
      </DialogContent>
    </Dialog>
  )
}
