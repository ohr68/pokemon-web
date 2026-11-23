import { pokehubApi } from '@/lib/pokehub-api.ts'

export interface GameDex {
  slug: string
  name: string
  generation: number
  // Pokémon in the game's own Pokédex.
  speciesCount: number
  // Pokémon in its National Pokédex; null when it doesn't have one.
  nationalCount: number | null
}

// The National Dex numbers in a game's own Pokédex, in the game's order.
export async function fetchGameDexSpecies (slug: string): Promise<number[]> {
  return (await pokehubApi.get<number[]>(`pokedex/species/game-dexes/${slug}/species`)).data
}

export async function fetchGameDexes (): Promise<GameDex[]> {
  return (await pokehubApi.get<GameDex[]>('pokedex/species/game-dexes')).data
}
