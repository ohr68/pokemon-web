import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeftRight, Search } from 'lucide-react'
import { toast } from 'sonner'
import type { OwnedPokemon } from '@/@types/pokehub.ts'
import { fetchMyPokemon } from '@/api/pokehub/trainer.ts'
import { fetchTrainerByCode, proposeTrade } from '@/api/pokehub/trades.ts'
import { PokemonMini } from '@/components/pokemon/pokemon-mini.tsx'
import { Button } from '@/components/ui/button.tsx'
import { Input } from '@/components/ui/input.tsx'
import { Spinner } from '@/components/ui/spinner.tsx'
import { getProblem } from '@/lib/pokehub-api.ts'
import { cn } from '@/lib/utils.ts'

export interface NewTradeProps {
  myTrainerId: string
}

export function NewTrade ({ myTrainerId }: NewTradeProps) {
  const queryClient = useQueryClient()
  const [codeInput, setCodeInput] = useState('')
  const [code, setCode] = useState<string | null>(null)
  const [theirPick, setTheirPick] = useState<string | null>(null)
  const [myPick, setMyPick] = useState<string | null>(null)

  const partner = useQuery({
    queryKey: ['pokehub', 'trainer-by-code', code],
    queryFn: () => fetchTrainerByCode({ code: code! }),
    enabled: code !== null,
    retry: false
  })

  const mine = useQuery({ queryKey: ['pokehub', 'me', 'pokemon'], queryFn: fetchMyPokemon })

  const propose = useMutation({
    mutationFn: proposeTrade,
    onSuccess: async () => {
      toast.success(`Offer sent to ${partner.data?.name}!`)
      setTheirPick(null)
      setMyPick(null)
      await queryClient.invalidateQueries({ queryKey: ['pokehub', 'trades'] })
    },
    onError: (error) => toast.error(getProblem(error)?.detail ?? 'Could not send the offer.')
  })

  function handleFind (event: FormEvent) {
    event.preventDefault()
    setTheirPick(null)
    setMyPick(null)
    setCode(codeInput.trim() || null)
  }

  const isMe = partner.data?.id === myTrainerId
  const notFound = getProblem(partner.error)?.status === 404

  return (
    <section className='flex flex-col gap-4 rounded-xl border p-4'>
      <div className='flex flex-col gap-1'>
        <h2 className='font-semibold'>New trade</h2>
        <p className='text-sm text-muted-foreground'>
          Ask a friend for their trainer code (it's on their Meus Pokémons page).
        </p>
      </div>

      <form onSubmit={handleFind} className='flex gap-2'>
        <Input
          value={codeInput}
          onChange={(event) => setCodeInput(event.target.value)}
          placeholder='ABCD-EFGH'
          aria-label='Trainer code'
          className='max-w-48 font-mono uppercase tracking-widest'
        />
        <Button type='submit' variant='outline' disabled={!codeInput.trim() || partner.isFetching}>
          <Search className='size-4' /> Find
        </Button>
      </form>

      {partner.isFetching && <Spinner className='size-5' />}
      {notFound && <p className='text-sm text-destructive'>No trainer has this code.</p>}
      {isMe && <p className='text-sm text-muted-foreground'>That's your own code. Trades need two trainers!</p>}

      {partner.data && !isMe && (
        <>
          <PokemonPicker
            title={`${partner.data.name}'s Pokémon: pick what you want`}
            pokemon={partner.data.pokemon}
            selected={theirPick}
            onSelect={setTheirPick}
            empty={`${partner.data.name} has no Pokémon to trade right now.`}
          />
          <PokemonPicker
            title='Your Pokémon: pick what you offer'
            // Trades happen from the hub, so Pokémon inside a game save can't be offered.
            pokemon={(mine.data ?? []).filter((p) => p.saveId === null)}
            selected={myPick}
            onSelect={setMyPick}
            empty="You don't have any Pokémon in the hub to offer. Move one out of a game first."
          />
          <Button
            className='self-start'
            disabled={!theirPick || !myPick || propose.isPending}
            onClick={() => propose.mutate({
              recipientId: partner.data.id,
              offeredPokemonId: myPick!,
              requestedPokemonId: theirPick!
            })}
          >
            <ArrowLeftRight className='size-4' /> Propose trade
          </Button>
        </>
      )}
    </section>
  )
}

interface PokemonPickerProps {
  title: string
  pokemon: OwnedPokemon[]
  selected: string | null
  onSelect: (pokemonId: string) => void
  empty: string
}

function PokemonPicker ({ title, pokemon, selected, onSelect, empty }: PokemonPickerProps) {
  return (
    <div className='flex flex-col gap-2'>
      <h3 className='text-sm font-semibold text-muted-foreground'>{title}</h3>
      {pokemon.length === 0 && <p className='text-sm text-muted-foreground'>{empty}</p>}
      <div className='grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6'>
        {pokemon.map((p) => (
          <button
            key={p.id}
            type='button'
            aria-pressed={selected === p.id}
            onClick={() => onSelect(p.id)}
            className={cn(
              'rounded-lg border p-2 transition hover:bg-muted',
              selected === p.id && 'border-primary bg-muted ring-2 ring-primary'
            )}
          >
            <PokemonMini {...p} />
          </button>
        ))}
      </div>
    </div>
  )
}
