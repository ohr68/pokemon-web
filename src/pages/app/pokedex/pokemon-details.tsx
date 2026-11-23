import { useState } from 'react'
import { Seo } from '@/components/seo.tsx'
import { useParams } from 'react-router-dom'
import { camelCase } from '@/lib/utils.ts'
import { useQuery } from '@tanstack/react-query'
import { fetchPokemonByName } from '@/api/fetch-pokemon-by-name.ts'
import { fetchPokemonSpecies } from '@/api/fetch-pokemon-species.ts'
import { PageLoading } from '@/components/page-loading.tsx'
import { PokedexFrame } from '@/components/pokemon/pokedex-frame.tsx'
import { PokemonAbout } from '@/components/pokemon/pokemon-about.tsx'
import { PokemonStats } from '@/components/pokemon/pokemon-stats.tsx'
import { PokemonEvolutionChain } from '@/components/pokemon/pokemon-evolution-chain.tsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.tsx'
import { PokemonDetailsArt } from './pokemon-details-art.tsx'
import { PokemonDetailsHeader } from './pokemon-details-header.tsx'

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

  const evolution = (
    <div className='flex flex-col gap-2'>
      <span className='text-xs font-semibold uppercase tracking-widest text-muted-foreground'>Evolution</span>
      <PokemonEvolutionChain url={species?.evolutionChain.url} currentName={species?.name} shiny={isShiny} />
    </div>
  )

  return (
    <>
      <Seo
        title={camelCase(name ?? 'Pokemon Details')}
        description='Shows all details related with to the selected Pokemon'
        name='pokemon.app'
        type='user'
      />
      <div className='flex w-full flex-col items-center justify-center overflow-y-auto overflow-x-hidden'>
        <PokemonDetailsHeader pokemon={pokemon} species={species} types={types} />
        <div className='flex w-full py-4 sm:p-4'>
          {/* The evolutions: on phones a second screen below the art, on larger screens a
              black panel over its bottom-right corner. */}
          <PokedexFrame secondary={pokemon && evolution} secondaryClassName='md:hidden'>
            <PokemonDetailsArt pokemon={pokemon} types={types} isShiny={isShiny} onShinyChange={setIsShiny} evolution={evolution} />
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
