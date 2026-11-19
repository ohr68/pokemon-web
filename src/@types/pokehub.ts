// Shapes returned by the PokeHub backend.

export interface Species {
  id: number
  name: string
  generation: number
  primaryType: string
  secondaryType: string | null
}

export interface SpeciesPage {
  items: Species[]
  page: number
  pageSize: number
  totalCount: number
}

export interface Trainer {
  id: string
  name: string
  starterSpeciesId: number | null
}

export interface OwnedPokemon {
  id: string
  speciesId: number
  speciesName: string
  primaryType: string
  secondaryType: string | null
  nickname: string | null
  level: number
  isShiny: boolean
  origin: string
  isOriginalTrainer: boolean
  obtainedOnUtc: string
}

export interface PokedexProgress {
  caught: number
  total: number
  caughtSpeciesIds: number[]
}
