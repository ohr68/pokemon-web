import type { OwnedPokemon, PokedexProgress, Save, Trainer, OwnedPokemonDetails } from '@/@types/pokehub.ts'
import { pokehubApi } from '@/lib/pokehub-api.ts'

// Everything under pokedex/me acts on the signed-in trainer.

export async function fetchMe (): Promise<Trainer> {
  const response = await pokehubApi.get<Trainer>('pokedex/me')

  return response.data
}

// Empty removes the picture.
export async function setMyAvatar (pokemonId: string | null) {
  await pokehubApi.put('pokedex/me/avatar', { pokemonId })
}

export async function fetchMyPokemon (): Promise<OwnedPokemon[]> {
  const response = await pokehubApi.get<OwnedPokemon[]>('pokedex/me/pokemon')

  return response.data
}

export async function fetchMyPokemonDetails (pokemonId: string): Promise<OwnedPokemonDetails> {
  return (await pokehubApi.get<OwnedPokemonDetails>(`pokedex/me/pokemon/${pokemonId}`)).data
}

export async function fetchMyProgress (): Promise<PokedexProgress> {
  const response = await pokehubApi.get<PokedexProgress>('pokedex/me/progress')

  return response.data
}

export async function chooseStarter ({ speciesId }: { speciesId: number }): Promise<string> {
  const response = await pokehubApi.post<string>('pokedex/me/starter', { speciesId })

  return response.data
}

export async function renamePokemon ({ pokemonId, nickname }: { pokemonId: string, nickname: string | null }) {
  await pokehubApi.put(`pokedex/me/pokemon/${pokemonId}/nickname`, { nickname })
}

export async function fetchMySaves (): Promise<Save[]> {
  const response = await pokehubApi.get<Save[]>('pokedex/me/saves')

  return response.data
}

// saveId empty moves the Pokémon back to the hub.
export async function movePokemon ({ pokemonId, saveId }: { pokemonId: string, saveId: string | null }) {
  await pokehubApi.post(`pokedex/me/pokemon/${pokemonId}/move`, { saveId })
}

export async function releasePokemon ({ pokemonId }: { pokemonId: string }) {
  await pokehubApi.post(`pokedex/me/pokemon/${pokemonId}/release`)
}
