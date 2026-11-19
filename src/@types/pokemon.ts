import type { Sprite } from '@/@types/sprites.ts'
import type { TypeSlot } from '@/@types/type-slote.ts'
import type { LinkDetails } from '@/@types/link-details.ts'

export interface PokemonAbility {
  ability: LinkDetails
  isHidden: boolean
  slot: number
}

export interface PokemonStat {
  baseStat: number
  effort: number
  stat: LinkDetails
}

export interface Pokemon {
  id: number
  name: string
  order: number
  weight: number
  abilities: Array<PokemonAbility>
  baseExperience: number
  forms: Array<any>
  gameIndices: Array<any>
  height: number
  heldItems: Array<any>
  isDefault: boolean
  locationAreaEncounters: string
  moves: Array<any>
  pastTypes: Array<any>
  species: LinkDetails
  sprites: Sprite
  stats: Array<PokemonStat>
  types: Array<TypeSlot>
}
