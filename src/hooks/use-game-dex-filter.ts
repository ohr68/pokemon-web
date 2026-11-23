import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { fetchGameDexes } from '@/api/pokehub/fetch-game-dexes.ts'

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
