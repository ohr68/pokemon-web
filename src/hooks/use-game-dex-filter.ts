import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { fetchGameDexes } from '@/api/pokehub/fetch-game-dexes.ts'

// The game filter and the search of the Pokédex screens. They live in the address, so going
// back from a Pokémon's page keeps them.
export function useGameDexFilter () {
  const [searchParams, setSearchParams] = useSearchParams()
  const { data: games = [] } = useQuery({ queryKey: ['pokehub', 'game-dexes'], queryFn: fetchGameDexes, staleTime: Infinity })

  const selected = games.find((game) => game.slug === searchParams.get('game')) ?? null
  const isNational = selected?.nationalCount != null && searchParams.get('dex') === 'national'
  const search = searchParams.get('q') ?? ''

  // Changes some of the address's filters and keeps the others.
  function update (changes: Record<string, string | null>, replace = false) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value)
        else next.delete(key)
      }
      return next
    }, { replace })
  }

  function setGame (slug: string | null) {
    update({ game: slug, dex: null })
  }

  function setNational (national: boolean) {
    if (!selected) return
    update({ dex: national ? 'national' : null })
  }

  // Typing replaces the address instead of adding a step to go back through for each letter.
  function setSearch (text: string) {
    update({ q: text.trim() === '' ? null : text }, true)
  }

  return { games, selected, isNational, search, setGame, setNational, setSearch }
}

export type GameDexFilter = ReturnType<typeof useGameDexFilter>
