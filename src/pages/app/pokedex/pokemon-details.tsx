import { Seo } from '@/components/seo.tsx'
import { NavLink, useParams } from 'react-router-dom'
import { camelCase, cn, getFormattedNumber } from '@/lib/utils.ts'
import { ArrowLeftIcon } from 'lucide-react'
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
import { Separator } from '@/components/ui/separator.tsx'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'

export function PokemonDetails () {
  const { name } = useParams<{ name: string }>()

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
            </div>
            <div className='flex'>
              {types.map((type) => (
                <PokemonTypeBadge key={type} type={type} />
              ))}
            </div>
          </div>
        </div>
        <div className='flex w-full p-4'>
          <PokedexFrame>
            <div
              className={cn('relative isolate overflow-hidden flex w-full aspect-4/3 max-h-[36rem] justify-center items-center bg-gradient-to-b border-0 rounded-md',
                getTypeStyle(types[0]).gradient)}
            >
              <PokemonArtBackdrop types={types} size='details' />
              <img
                src={pokemon?.sprites.other.home.frontDefault ?? pokemon?.sprites.other.officialArtwork?.frontDefault}
                className='h-4/5 w-4/5 object-contain drop-shadow-lg'
                alt={pokemon?.name}
              />
            </div>
          </PokedexFrame>
        </div>

        <Separator className='my-4' />
        {pokemon && (
          <div className='flex w-full'>
            <Accordion
              type='multiple'
              className='w-full'
              defaultValue={['about', 'stats', 'evolution']}
            >
              <AccordionItem value='about'>
                <AccordionTrigger>About</AccordionTrigger>
                <AccordionContent>
                  <PokemonAbout pokemon={pokemon} species={species} />
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value='stats'>
                <AccordionTrigger>Base stats</AccordionTrigger>
                <AccordionContent>
                  <PokemonStats stats={pokemon.stats} type={types[0]} />
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value='evolution'>
                <AccordionTrigger>Evolution</AccordionTrigger>
                <AccordionContent>
                  <PokemonEvolutionChain url={species?.evolutionChain.url} currentName={species?.name} />
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        )}
      </div>
      {(isLoading) && (
        <PageLoading />
      )}
    </>
  )
}
