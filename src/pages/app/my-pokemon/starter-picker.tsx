import { useMutation, useQueries, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { chooseStarter } from '@/api/pokehub/trainer.ts'
import { fetchSpeciesById } from '@/api/pokehub/fetch-species-by-id.ts'
import { getProblem } from '@/lib/pokehub-api.ts'
import { homeSprite } from '@/lib/sprites.ts'
import { camelCase, cn } from '@/lib/utils.ts'
import { getTypeStyle } from '@/lib/pokemon-types.ts'
import { PokemonTypeBadge } from '@/components/pokemon/pokemon-type-badge.tsx'

// Grass, fire and water starters of every generation; the backend accepts exactly these.
const STARTERS_BY_GENERATION = [
  [1, 4, 7],
  [152, 155, 158],
  [252, 255, 258],
  [387, 390, 393],
  [495, 498, 501],
  [650, 653, 656],
  [722, 725, 728],
  [810, 813, 816],
  [906, 909, 912]
]

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX']

export function StarterPicker () {
  const queryClient = useQueryClient()

  const speciesQueries = useQueries({
    queries: STARTERS_BY_GENERATION.flat().map((id) => ({
      queryKey: ['pokehub', 'species', id],
      queryFn: () => fetchSpeciesById({ id }),
      staleTime: Infinity
    }))
  })

  const speciesById = new Map(speciesQueries.flatMap((query) => (query.data ? [[query.data.id, query.data]] : [])))

  const { mutate: choose, isPending, variables } = useMutation({
    mutationFn: chooseStarter,
    onSuccess: async () => {
      toast.success('Your journey begins!')
      await queryClient.invalidateQueries({ queryKey: ['pokehub', 'me'] })
    },
    onError: (error) => toast.error(getProblem(error)?.detail ?? 'Could not choose this starter.')
  })

  return (
    <div className='flex flex-col gap-6'>
      <div className='flex flex-col gap-1 text-center'>
        <h2 className='text-xl font-semibold'>Choose your first partner</h2>
        <p className='text-sm text-muted-foreground'>
          Pick one starter from any generation. You can only choose once.
        </p>
      </div>

      {STARTERS_BY_GENERATION.map((generation, index) => (
        <section key={ROMAN[index]} className='flex flex-col gap-2'>
          <h3 className='text-sm font-semibold text-muted-foreground'>Generation {ROMAN[index]}</h3>
          <div className='grid grid-cols-3 gap-2 sm:gap-4'>
            {generation.map((id) => {
              const species = speciesById.get(id)
              const isChoosing = isPending && variables?.speciesId === id

              return (
                <button
                  key={id}
                  type='button'
                  disabled={isPending || !species}
                  onClick={() => choose({ speciesId: id })}
                  className={cn(
                    'flex flex-col items-center gap-1 rounded-xl bg-gradient-to-b p-2 transition hover:scale-[1.03] disabled:opacity-60 sm:p-3',
                    getTypeStyle(species?.primaryType).gradient,
                    isChoosing && 'animate-pulse'
                  )}
                >
                  <img src={homeSprite(id)} alt={species?.name ?? `#${id}`} className='size-20 object-contain drop-shadow sm:size-28' />
                  <span className='text-sm font-semibold text-white drop-shadow'>
                    {species ? camelCase(species.name) : '...'}
                  </span>
                  {species && (
                    <span className='hidden sm:block'>
                      <PokemonTypeBadge type={species.primaryType} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
