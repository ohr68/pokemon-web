import { Fragment } from 'react'
import { useQuery } from '@tanstack/react-query'
import { NavLink } from 'react-router-dom'
import { ChevronRightIcon } from 'lucide-react'
import { fetchEvolutionChain } from '@/api/fetch-evolution-chain.ts'
import type { EvolutionChain } from '@/@types/evolution-chain.ts'
import { camelCase, cn } from '@/lib/utils.ts'
import { Spinner } from '@/components/ui/spinner.tsx'
import { homeSprite } from '@/lib/sprites.ts'

export interface PokemonEvolutionChainProps {
  url?: string
  currentName?: string
  // Shows the shiny sprites.
  shiny?: boolean
}

interface Stage {
  name: string
  id: number
  minLevel?: number
}

// The species URL ends in its dex id: .../pokemon-species/1/
function getIdFromUrl (url: string) {
  return Number(url.split('/').filter(Boolean).at(-1))
}

// Flattens the nested chain into stages. Each stage can hold several
// Pokémon when the line branches (Eevee, Oddish, ...).
function toStages (chain: EvolutionChain): Array<Array<Stage>> {
  const stages: Array<Array<Stage>> = []
  let current: Array<EvolutionChain> = [chain]

  while (current.length > 0) {
    stages.push(current.map((node) => ({
      name: node.species.name,
      id: getIdFromUrl(node.species.url),
      minLevel: node.evolutionDetails[0]?.minLevel ?? undefined
    })))
    current = current.flatMap((node) => node.evolvesTo)
  }

  return stages
}

export function PokemonEvolutionChain ({ url, currentName, shiny = false }: PokemonEvolutionChainProps) {
  const { data, isLoading } = useQuery({
    queryKey: ['evolution-chain', url],
    queryFn: () => fetchEvolutionChain({ endpoint: url! }),
    enabled: !!url
  })

  if (isLoading || !data) {
    return <Spinner className='mx-auto size-5' />
  }

  const stages = toStages(data.chain)

  if (stages.length === 1) {
    return <p className='text-muted-foreground'>This Pokémon does not evolve.</p>
  }

  return (
    <div className='flex flex-wrap items-center justify-center gap-1 sm:gap-2'>
      {stages.map((stage, index) => (
        <Fragment key={index}>
          {index > 0 && (
            <div className='flex flex-col items-center text-muted-foreground'>
              <ChevronRightIcon className='size-5' />
              {stage[0]?.minLevel && <span className='text-xs'>Lv. {stage[0].minLevel}</span>}
            </div>
          )}
          <div className='flex flex-wrap justify-center gap-2'>
            {stage.map(({ name, id }) => (
              <NavLink
                key={name}
                to={`/details/${name}`}
                className={cn(
                  // sized so a three-stage line fits one row on a 375px phone
                  'flex w-[4.5rem] flex-col items-center gap-1 rounded-lg px-0.5 py-1.5 transition-colors hover:bg-muted sm:w-28 sm:p-2',
                  name === currentName && 'bg-muted ring-1 ring-border'
                )}
              >
                <img src={homeSprite(id, shiny)} alt={name} loading='lazy' className='size-16 object-contain drop-shadow sm:size-20' />
                <span className='max-w-full truncate text-[0.65rem] font-semibold sm:text-sm'>{camelCase(name)}</span>
              </NavLink>
            ))}
          </div>
        </Fragment>
      ))}
    </div>
  )
}
