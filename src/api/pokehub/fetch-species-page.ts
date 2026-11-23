import type { SpeciesPage } from '@/@types/pokehub.ts'
import { pokehubApi } from '@/lib/pokehub-api.ts'

export interface FetchSpeciesPageParams {
  page: number
  pageSize: number
  search?: string
  type?: string
  generation?: number
  // A game's own Pokédex, or its National one.
  game?: string
  national?: boolean
}

export async function fetchSpeciesPage (params: FetchSpeciesPageParams): Promise<SpeciesPage> {
  const response = await pokehubApi.get<SpeciesPage>('pokedex/species', { params })

  return response.data
}
