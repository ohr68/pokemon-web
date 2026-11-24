import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { OwnedPokemon, Save } from '@/@types/pokehub.ts'
import { shortGameName } from '@/lib/game-names.ts'

const HUB = 'hub'

export interface PokemonLocationOption {
  // Empty for every Pokémon, "hub", or a game's id.
  value: string | null
  label: string
  count: number
}

// Filters the trainer's Pokémon by where they really are: one of their games, or the hub.
// It lives in the address, so going back from a Pokémon's page keeps it.
export function usePokemonLocationFilter (pokemon: OwnedPokemon[] | undefined, saves: Save[] | undefined) {
  const [searchParams, setSearchParams] = useSearchParams()
  const value = searchParams.get('in')

  const options = useMemo<PokemonLocationOption[]>(() => {
    const all = pokemon ?? []

    return [
      { value: null, label: 'Todos', count: all.length },
      ...(saves ?? []).map((save) => ({
        value: save.gameId,
        label: shortGameName(save.gameName),
        count: all.filter((p) => p.saveId === save.id).length
      })),
      { value: HUB, label: 'Hub', count: all.filter((p) => p.saveId === null).length }
    ]
  }, [pokemon, saves])

  const shown = useMemo(() => {
    if (!pokemon || value === null) return pokemon
    if (value === HUB) return pokemon.filter((p) => p.saveId === null)
    if (!saves) return undefined

    const save = saves.find((s) => s.gameId === value)

    // A game the trainer doesn't have (an old link) shows everything.
    return save ? pokemon.filter((p) => p.saveId === save.id) : pokemon
  }, [pokemon, saves, value])

  const selected = options.find((option) => option.value === value) ?? options[0]

  function handleSelect (next: string | null) {
    setSearchParams(next ? { in: next } : {})
  }

  return { options, selected, shown, handleSelect }
}
