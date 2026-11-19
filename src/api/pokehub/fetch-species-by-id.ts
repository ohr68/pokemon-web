import type { Species } from '@/@types/pokehub.ts'
import { pokehubApi } from '@/lib/pokehub-api.ts'

export async function fetchSpeciesById ({ id }: { id: number }): Promise<Species> {
  const response = await pokehubApi.get<Species>(`pokedex/species/${id}`)

  return response.data
}
