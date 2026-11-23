import { useQuery } from '@tanstack/react-query'
import type { Species } from '@/@types/pokehub.ts'
import { fetchSpeciesPage } from '@/api/pokehub/fetch-species-page.ts'

const PAGE_SIZE = 200

async function fetchAllSpecies () {
  const species: Species[] = []
  let page = 1
  let total = 0

  do {
    const result = await fetchSpeciesPage({ page, pageSize: PAGE_SIZE })
    species.push(...result.items)
    total = result.totalCount
    page++
  } while (species.length < total)

  return species
}

// The whole catalog, for pickers. It rarely changes, so it's loaded once per visit.
export function useAllSpecies () {
  return useQuery({ queryKey: ['pokehub', 'species', 'every'], queryFn: fetchAllSpecies, staleTime: Infinity })
}
