import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, BookOpen, Gamepad2, House, Sparkles } from 'lucide-react'
import type { PokemonGameStatus } from '@/@types/pokehub.ts'
import { fetchPokemonSpecies } from '@/api/fetch-pokemon-species.ts'
import { fetchMyPokemonDetails } from '@/api/pokehub/trainer.ts'
import { Seo } from '@/components/seo.tsx'
import { PageLoading } from '@/components/page-loading.tsx'
import { Button } from '@/components/ui/button.tsx'
import { PokemonArtBackdrop } from '@/components/pokemon/pokemon-art-backdrop.tsx'
import { PokemonEvolutionChain } from '@/components/pokemon/pokemon-evolution-chain.tsx'
import { PokemonTypeBadge } from '@/components/pokemon/pokemon-type-badge.tsx'
import { getProblem } from '@/lib/pokehub-api.ts'
import { getTypeStyle } from '@/lib/pokemon-types.ts'
import { homeSprite } from '@/lib/sprites.ts'
import { camelCase, cn } from '@/lib/utils.ts'
import { BattleDetails } from './battle-details.tsx'

// One of the trainer's own Pokémon: above all, how it is in each game it has been in.
export function OwnedPokemonDetails () {
  const { pokemonId = '' } = useParams<{ pokemonId: string }>()
  const details = useQuery({
    queryKey: ['pokehub', 'me', 'pokemon', pokemonId],
    queryFn: () => fetchMyPokemonDetails(pokemonId),
    retry: false
  })
  const speciesName = details.data?.pokemon.speciesName
  const species = useQuery({
    queryKey: ['pokemon-species', speciesName],
    queryFn: () => fetchPokemonSpecies({ name: speciesName! }),
    enabled: !!speciesName
  })

  if (details.isLoading) return <PageLoading />

  if (!details.data) {
    return (
      <div className='mx-auto flex max-w-md flex-col items-center gap-4 rounded-2xl border p-8 text-center'>
        <p>{getProblem(details.error)?.detail ?? 'Este Pokémon não está com você.'}</p>
        <Button asChild variant='outline'><Link to='/my-pokemon'>Voltar a Meus Pokémons</Link></Button>
      </div>
    )
  }

  const { pokemon, games } = details.data
  const name = camelCase(pokemon.speciesName)
  const types = [pokemon.primaryType, pokemon.secondaryType].filter((type): type is string => type !== null)
  const isInHub = pokemon.saveId === null

  return (
    <>
      <Seo title={pokemon.nickname ?? name} description='Como este Pokémon está em cada jogo' name='pokemon.app' type='user' />

      <div className='mx-auto flex w-full max-w-5xl flex-col gap-6'>
        <Link to='/my-pokemon' className='flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground'>
          <ArrowLeft className='size-4' /> Meus Pokémons
        </Link>

        <section className='grid overflow-hidden rounded-2xl border bg-card md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]'>
          <div className={cn('relative isolate flex aspect-4/3 items-center justify-center overflow-hidden bg-gradient-to-b md:aspect-auto md:min-h-72', getTypeStyle(pokemon.primaryType).gradient)}>
            <PokemonArtBackdrop types={types} />
            <img src={homeSprite(pokemon.speciesId, pokemon.isShiny)} alt={name} className='h-4/5 w-4/5 object-contain drop-shadow-lg' />
            {pokemon.isShiny && (
              <span className='absolute right-3 top-3 flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 text-xs font-semibold text-yellow-300'>
                <Sparkles className='size-3' /> Shiny
              </span>
            )}
          </div>

          <div className='flex min-w-0 flex-col gap-4 p-5'>
            <div className='flex flex-wrap items-start justify-between gap-3'>
              <div className='flex min-w-0 flex-col'>
                <h1 className='truncate text-3xl font-bold tracking-tight'>{pokemon.nickname ?? name}</h1>
                <span className='text-sm text-muted-foreground'>{pokemon.nickname ? `${name} · ` : ''}Nv. {pokemon.level}</span>
              </div>
              <Button asChild variant='outline' size='sm'>
                <Link to={`/details/${pokemon.speciesName}`}><BookOpen className='size-4' /> Ver na Pokédex</Link>
              </Button>
            </div>

            <div className='flex flex-wrap items-center gap-y-1'>
              {types.map((type) => <PokemonTypeBadge key={type} type={type} />)}
            </div>

            <span className='flex items-center gap-2 text-sm'>
              {isInHub ? <House className='size-4' /> : <Gamepad2 className='size-4' />}
              {isInHub ? 'No hub do PokeHub' : pokemon.isAwaitingDelivery ? `Aguardando entrar em ${pokemon.gameName}` : `Em ${pokemon.gameName}`}
            </span>

            <div className='mt-auto flex flex-col gap-2 border-t pt-4'>
              <span className='text-xs font-semibold uppercase tracking-widest text-muted-foreground'>Evolução</span>
              <PokemonEvolutionChain url={species.data?.evolutionChain.url} currentName={species.data?.name} shiny={pokemon.isShiny} />
            </div>
          </div>
        </section>

        <section className='flex flex-col gap-4'>
          <h2 className='text-xl font-semibold'>Por jogo</h2>

          {games.length === 0 && (
            <p className='rounded-xl border p-5 text-sm text-muted-foreground'>
              Este Pokémon ainda não passou por nenhum jogo. Mova-o para um jogo e sincronize para ver como ele está lá.
            </p>
          )}

          {games.map((game) => <GameStatusCard key={game.gameId} game={game} />)}
        </section>
      </div>
    </>
  )
}

function GameStatusCard ({ game }: { game: PokemonGameStatus }) {
  const place = game.isAwaitingDelivery ? 'Aguardando entrega' : game.isHere ? 'Está aqui agora' : 'Já passou por aqui'

  return (
    <article className='flex flex-col gap-4 rounded-xl border bg-card p-5'>
      <header className='flex flex-wrap items-center justify-between gap-2'>
        <span className='flex items-center gap-2 font-semibold'>
          <Gamepad2 className='size-5' /> {game.gameName}
          {game.level !== null && <span className='text-sm font-normal text-muted-foreground'>Nv. {game.level}</span>}
        </span>
        <span className={cn(
          'rounded-full px-2.5 py-0.5 text-xs font-medium',
          game.isHere && !game.isAwaitingDelivery ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-muted text-muted-foreground'
        )}
        >
          {place}
        </span>
      </header>

      {game.battleData
        ? <BattleDetails json={game.battleData} />
        : <p className='text-sm text-muted-foreground'>Sem dados ainda: sincronize este jogo com o Pokémon dentro dele.</p>}

      {game.updatedOnUtc && (
        <span className='text-xs text-muted-foreground'>
          {game.isHere ? 'Última sincronização' : 'Como estava na última sincronização'}: {new Date(game.updatedOnUtc).toLocaleString()}
        </span>
      )}
    </article>
  )
}
