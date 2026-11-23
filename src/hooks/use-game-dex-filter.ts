import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { fetchGameDexes, fetchGameDexSpecies } from '@/api/pokehub/fetch-game-dexes.ts'

// The game filter of the Pokédex screens. It lives in the address, so going back from a
// Pokémon's page keeps it.
export function useGameDexFilter () {
  const [searchParams, setSearchParams] = useSearchParams()
  const { data: games = [] } = useQuery({ queryKey: ['pokehub', 'game-dexes'], queryFn: fetchGameDexes, staleTime: Infinity })

  const selected = games.find((game) => game.slug === searchParams.get('game')) ?? null
  const isNational = selected?.nationalCount != null && searchParams.get('dex') === 'national'

  function setGame (slug: string | null) {
    setSearchParams(slug ? { game: slug } : {})
  }

  function setNational (national: boolean) {
    if (!selected) return
    setSearchParams(national ? { game: selected.slug, dex: 'national' } : { game: selected.slug })
  }

  return { games, selected, isNational, setGame, setNational }
}

export type GameDexFilter = ReturnType<typeof useGameDexFilter>

// Keeps the items whose species is in the chosen Pokédex, in that Pokédex's order.
export function useFilteredByGameDex<T extends { speciesId: number }> (items: T[] | undefined, filter: GameDexFilter) {
  const { selected, isNational } = filter
  const slug = !isNational ? selected?.slug : undefined

  const { data: gameOrder, isLoading } = useQuery({
    queryKey: ['pokehub', 'game-dexes', slug, 'species'],
    queryFn: () => fetchGameDexSpecies(slug!),
    enabled: slug !== undefined,
    staleTime: Infinity
  })

  const filtered = useMemo(() => {
    if (!items || !selected) return items

    if (isNational) {
      return items
        .filter((item) => item.speciesId <= selected.nationalCount!)
        .sort((a, b) => a.speciesId - b.speciesId)
    }

    if (!gameOrder) return undefined

    const position = new Map(gameOrder.map((speciesId, index) => [speciesId, index]))

    return items
      .filter((item) => position.has(item.speciesId))
      .sort((a, b) => position.get(a.speciesId)! - position.get(b.speciesId)!)
  }, [items, selected, isNational, gameOrder])

  return { items: filtered, isLoading }
}
