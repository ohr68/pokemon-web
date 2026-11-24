import { useEffect, useMemo, useRef } from 'react'
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { Seo } from '@/components/seo.tsx'
import { GameDexFilters } from '@/components/pokemon/game-dex-filters.tsx'
import { PokemonCard } from '@/components/pokemon/pokemon-card.tsx'
import { PageLoading } from '@/components/page-loading.tsx'
import { fetchSpeciesPage } from '@/api/pokehub/fetch-species-page.ts'
import { useGameDexFilter } from '@/hooks/use-game-dex-filter.ts'
import { useMyProgress } from '@/hooks/use-my-progress.ts'
import { normalizePokedexSearch } from '@/lib/pokedex-search.ts'
import { homeSprite } from '@/lib/sprites.ts'
import { cn } from '@/lib/utils.ts'
import type { Species } from '@/@types/pokehub.ts'
import type { TypeSlot } from '@/@types/type-slote.ts'

const PAGE_SIZE = 100

// The card still takes PokéAPI-style type slots.
function toTypeSlots (species: Species): TypeSlot[] {
  return [species.primaryType, species.secondaryType]
    .filter((type): type is string => type !== null)
    .map((name, index) => ({ slot: index + 1, type: { name, url: '' } }))
}

export function Pokedex () {
  const loadMoreRef = useRef<HTMLDivElement | null>(null)
  const filter = useGameDexFilter()
  const { isNational } = filter
  const game = filter.selected?.slug
  const search = normalizePokedexSearch(filter.search)

  // One PokeHub request per 100 species, instead of one PokéAPI request per Pokémon.
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isPlaceholderData
  } = useInfiniteQuery({
    queryKey: ['pokehub', 'species', game ?? 'all', isNational, search ?? ''],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => fetchSpeciesPage({ page: pageParam, pageSize: PAGE_SIZE, game, national: isNational || undefined, search }),
    getNextPageParam: (lastPage) =>
      lastPage.page * lastPage.pageSize < lastPage.totalCount ? lastPage.page + 1 : undefined,
    // A new search or game keeps the current list on screen, dimmed, until its results arrive.
    placeholderData: keepPreviousData
  })

  const { data: progress } = useMyProgress()

  const caughtSpeciesIds = useMemo(() => new Set(progress?.caughtSpeciesIds), [progress])

  useEffect(() => {
    if (!loadMoreRef.current || !hasNextPage) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isFetchingNextPage) {
          fetchNextPage()
        }
      },
      { rootMargin: '300px' }
    )

    observer.observe(loadMoreRef.current)
    return () => observer.disconnect()
  }, [fetchNextPage, hasNextPage, isFetchingNextPage])

  return (
    <>
      <Seo
        title='Pokedex'
        description='All existing Pokemons'
        name='pokemon.app'
        type='user'
      />

      <GameDexFilters filter={filter} total={isPlaceholderData ? undefined : data?.pages[0]?.totalCount} />

      <div
        aria-busy={isPlaceholderData}
        className={cn('grid grid-cols-1 gap-4 transition-opacity sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4', isPlaceholderData && 'opacity-50')}
      >
        {data?.pages.flatMap(page =>
          page.items.map(species => (
            <PokemonCard
              key={species.id}
              name={species.name}
              id={species.id}
              imageUrl={homeSprite(species.id)}
              types={toTypeSlots(species)}
              caught={caughtSpeciesIds.has(species.id)}
            />
          ))
        )}
      </div>

      {!isLoading && !isPlaceholderData && search && data?.pages[0]?.totalCount === 0 && (
        <p className='py-10 text-center text-sm text-muted-foreground'>
          Nenhum Pokémon com “{filter.search.trim()}”{filter.selected ? ` em ${filter.selected.name}` : ''}.
        </p>
      )}

      {(isLoading || isFetchingNextPage) && (
        <PageLoading />
      )}

      <div ref={loadMoreRef} />
    </>
  )
}
