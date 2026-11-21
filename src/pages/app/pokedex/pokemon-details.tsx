import { useState } from 'react'
import { Seo } from '@/components/seo.tsx'
import { NavLink, useParams } from 'react-router-dom'
import { camelCase, cn, getFormattedNumber } from '@/lib/utils.ts'
import { ArrowLeftIcon, Sparkles } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { fetchPokemonByName } from '@/api/fetch-pokemon-by-name.ts'
import { fetchPokemonSpecies } from '@/api/fetch-pokemon-species.ts'
import { PageLoading } from '@/components/page-loading.tsx'
import { getTypeStyle } from '@/lib/pokemon-types.ts'
import { PokemonArtBackdrop } from '@/components/pokemon/pokemon-art-backdrop.tsx'
import { PokedexFrame } from '@/components/pokemon/pokedex-frame.tsx'
import { PokemonTypeBadge } from '@/components/pokemon/pokemon-type-badge.tsx'
import { PokemonAbout } from '@/components/pokemon/pokemon-about.tsx'
import { PokemonStats } from '@/components/pokemon/pokemon-stats.tsx'
import { PokemonEvolutionChain } from '@/components/pokemon/pokemon-evolution-chain.tsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.tsx'

export function PokemonDetails () {
  const { name } = useParams<{ name: string }>()
  const [isShiny, setIsShiny] = useState(false)

  const { data: pokemon, isLoading } = useQuery({
    queryKey: ['pokemon', name],
    queryFn: () => fetchPokemonByName({ name: name! }),
    enabled: !!name
  })

  // Forms like "deoxys-normal" share one species, so fetch it by the species name.
  const speciesName = pokemon?.species.name
  const { data: species } = useQuery({
    queryKey: ['pokemon-species', speciesName],
    queryFn: () => fetchPokemonSpecies({ name: speciesName! }),
    enabled: !!speciesName
  })

  const types = pokemon?.types.map(({ type }) => type.name) ?? []

  const art = pokemon?.sprites.other
  const normalArt = art?.home.frontDefault ?? art?.officialArtwork?.frontDefault
  const shinyArt = art?.home.frontShiny ?? art?.officialArtwork?.frontShiny

  const evolution = (
    <div className='flex flex-col gap-2'>
      <span className='text-xs font-semibold uppercase tracking-widest text-muted-foreground'>Evolution</span>
      <PokemonEvolutionChain url={species?.evolutionChain.url} currentName={species?.name} shiny={isShiny} />
    </div>
  )

  // Like the games' special categories; most species have none.
  const category = species?.isMythical
    ? { label: 'Mythical', className: 'bg-fuchsia-600' }
    : species?.isLegendary
      ? { label: 'Legendary', className: 'bg-amber-500' }
      : species?.isBaby
        ? { label: 'Baby', className: 'bg-sky-500' }
        : null

  return (
    <>
      <Seo
        title={camelCase(name ?? 'Pokemon Details')}
        description='Shows all details related with to the selected Pokemon'
        name='pokemon.app'
        type='user'
      />
      <div className='flex w-full flex-col items-center justify-center overflow-y-auto overflow-x-hidden'>
        <div className='flex w-full items-center'>
          <NavLink to='/'>
            <ArrowLeftIcon />
          </NavLink>
          <div className='flex w-full flex-col items-center gap-2'>
            <div className='flex items-baseline gap-3'>
              <span className='font-semibold text-2xl'>{camelCase(pokemon?.name ?? 'Pokemon name')}</span>
              <span className='text-muted-foreground font-semibold'>{getFormattedNumber(pokemon?.id ?? null)}</span>
              {category && (
                <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold text-white', category.className)}>
                  {category.label}
                </span>
              )}
            </div>
            <div className='flex'>
              {types.map((type) => (
                <PokemonTypeBadge key={type} type={type} />
              ))}
            </div>
          </div>
        </div>
        <div className='flex w-full py-4 sm:p-4'>
          {/* The evolutions: on phones a second screen below the art, on larger screens a
              black panel over its bottom-right corner. */}
          <PokedexFrame secondary={pokemon && evolution} secondaryClassName='md:hidden'>
            <div
              className={cn('relative isolate overflow-hidden flex w-full aspect-4/3 max-h-[36rem] justify-center items-center bg-gradient-to-b border-0 rounded-md',
                getTypeStyle(types[0]).gradient)}
            >
              <PokemonArtBackdrop types={types} size='details' />
              {shinyArt && (
                <button
                  type='button'
                  aria-pressed={isShiny}
                  onClick={() => setIsShiny(!isShiny)}
                  className={cn(
                    'absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold shadow-md ring-1 transition-colors',
                    isShiny ? 'bg-yellow-400 text-black ring-yellow-300' : 'bg-black/40 text-white ring-white/20 hover:bg-black/55'
                  )}
                >
                  <Sparkles className='size-3.5' />
                  Shiny
                </button>
              )}
              <img
                src={isShiny && shinyArt ? shinyArt : normalArt}
                // On larger screens the art moves up and shrinks to stay clear of the evolution panel.
                className='h-4/5 w-4/5 object-contain drop-shadow-lg md:h-[62%] md:-translate-y-[14%]'
                alt={pokemon?.name}
              />
              {pokemon && (
                <div className='dark absolute bottom-3 right-3 hidden max-w-[calc(100%-1.5rem)] rounded-xl bg-black/45 p-3 backdrop-blur-sm text-foreground shadow-xl ring-1 ring-white/10 md:block'>
                  {evolution}
                </div>
              )}
            </div>
          </PokedexFrame>
        </div>

        {pokemon && (
          <Tabs defaultValue='about' className='w-full px-4'>
            <TabsList>
              <TabsTrigger value='about'>About</TabsTrigger>
              <TabsTrigger value='stats'>Base stats</TabsTrigger>
            </TabsList>
            <TabsContent value='about'>
              <PokemonAbout pokemon={pokemon} species={species} />
            </TabsContent>
            <TabsContent value='stats'>
              <PokemonStats stats={pokemon.stats} />
            </TabsContent>
          </Tabs>
        )}
      </div>
      {(isLoading) && (
        <PageLoading />
      )}
    </>
  )
}
