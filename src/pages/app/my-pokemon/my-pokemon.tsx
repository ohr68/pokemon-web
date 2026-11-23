import { useQuery } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { Seo } from '@/components/seo.tsx'
import { PageLoading } from '@/components/page-loading.tsx'
import { Spinner } from '@/components/ui/spinner.tsx'
import { fetchMe, fetchMyPokemon, fetchMySaves } from '@/api/pokehub/trainer.ts'
import { useMyProgress } from '@/hooks/use-my-progress.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { OwnedPokemonCard } from './owned-pokemon-card.tsx'
import { PokedexProgress } from './pokedex-progress.tsx'
import { PokemonLocationFilter } from './pokemon-location-filter.tsx'
import { StarterPicker } from './starter-picker.tsx'
import { TrainerCode } from './trainer-code.tsx'
import { usePokemonLocationFilter } from './use-pokemon-location-filter.ts'

export function MyPokemon () {
  const auth = useAuth()

  // Right after registration the trainer doesn't exist yet (404): it's created from the
  // UserRegistered event a few seconds later, so keep checking until it appears.
  const trainer = useQuery({
    queryKey: ['pokehub', 'me', 'trainer'],
    queryFn: fetchMe,
    enabled: auth.isAuthenticated,
    retry: false,
    refetchInterval: (query) => getProblem(query.state.error)?.status === 404 ? 3000 : false
  })

  const hasStarter = trainer.data?.starterSpeciesId != null

  const pokemon = useQuery({
    queryKey: ['pokehub', 'me', 'pokemon'],
    queryFn: fetchMyPokemon,
    enabled: hasStarter
  })

  const saves = useQuery({
    queryKey: ['pokehub', 'me', 'saves'],
    queryFn: fetchMySaves,
    enabled: hasStarter
  })

  const progress = useMyProgress()
  const locationFilter = usePokemonLocationFilter(pokemon.data, saves.data)

  if (auth.isLoading || (auth.isAuthenticated && trainer.isLoading)) {
    return <PageLoading />
  }

  const isPreparing = getProblem(trainer.error)?.status === 404

  return (
    <>
      <Seo title='Meus Pokémons' description='Your trainer, starter and Pokémon' name='pokemon.app' type='user' />

      <div className='mx-auto flex w-full max-w-6xl flex-col gap-6'>
        <div className='flex flex-col gap-1'>
          <h1 className='text-2xl font-semibold'>
            {trainer.data ? `${trainer.data.name}'s Pokémon` : 'Meus Pokémons'}
          </h1>
          {trainer.data && <TrainerCode code={trainer.data.code} />}
        </div>

        {isPreparing && (
          <div className='flex items-center gap-3 rounded-xl border p-6'>
            <Spinner className='size-5' />
            <span>Preparing your trainer card... this takes a few seconds after signing up.</span>
          </div>
        )}

        {trainer.isError && !isPreparing && (
          <p className='text-destructive'>Could not load your trainer. Try again later.</p>
        )}

        {trainer.data && !hasStarter && <StarterPicker />}

        {hasStarter && (
          <>
            {progress.data && <PokedexProgress progress={progress.data} />}

            {(pokemon.data?.length ?? 0) > 0 && (
              <PokemonLocationFilter options={locationFilter.options} selected={locationFilter.selected} onSelect={locationFilter.handleSelect} />
            )}

            {pokemon.isLoading && <PageLoading />}

            {pokemon.data?.length === 0 && (
              <p className='rounded-xl border p-6 text-center text-muted-foreground'>
                No Pokémon with you right now. Catching them comes with the games!
              </p>
            )}

            {(pokemon.data?.length ?? 0) > 0 && locationFilter.shown?.length === 0 && (
              <p className='rounded-xl border p-6 text-center text-muted-foreground'>
                Você não tem Pokémon em {locationFilter.selected.label}.
              </p>
            )}

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'>
              {locationFilter.shown?.map((owned) => <OwnedPokemonCard key={owned.id} pokemon={owned} saves={saves.data ?? []} />)}
            </div>
          </>
        )}
      </div>
    </>
  )
}
