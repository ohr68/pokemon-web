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
  // Public code other trainers use to find this one: ABCD-EFGH
  code: string
  starterSpeciesId: number | null
  // The Pokémon shown as the trainer's picture, while they own it.
  avatarPokemonId: string | null
  avatarSpeciesId: number | null
  avatarIsShiny: boolean | null
}

export interface TrainerShowcase {
  id: string
  name: string
  code: string
  pokemon: OwnedPokemon[]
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
  // Where it is: a game save, or the PokeHub hub when empty.
  saveId: string | null
  gameName: string | null
  // Moved into a game's save on PokeHub, not yet written into the game itself.
  isAwaitingDelivery: boolean
  // In the game's own save: only the game can send it back to the hub.
  isInsideGame: boolean
}

// How a Pokémon is in one game, as of that game's last sync.
export interface PokemonGameStatus {
  gameId: string
  gameName: string
  // It's in this game's save now.
  isHere: boolean
  isAwaitingDelivery: boolean
  level: number | null
  // JSON (see BattleData); empty until the game syncs it.
  battleData: string | null
  updatedOnUtc: string | null
}

export interface OwnedPokemonDetails {
  pokemon: OwnedPokemon
  games: PokemonGameStatus[]
}

// "gen3": Ruby to LeafGreen's item numbers. "modern": X to Ultra Moon's.
export type ItemNumbering = 'gen3' | 'modern'

export interface BattleData {
  nature: number
  abilitySlot: number
  // In the numbering of the games named by heldItemNumbering; 0 for none.
  heldItemId: number
  // Missing in data synced before items had names.
  heldItemNumbering?: ItemNumbering
  friendship: number
  moves: Array<{ id: number, pp: number, ppUps: number }>
  // HP, Attack, Defense, Speed, Sp. Atk, Sp. Def.
  ivs: number[]
  evs: number[]
  // Only for Pokémon in the party.
  stats: {
    currentHp: number
    maxHp: number
    attack: number
    defense: number
    speed: number
    specialAttack: number
    specialDefense: number
  } | null
}

export interface Save {
  id: string
  gameId: string
  gameName: string
  createdOnUtc: string
  pokemonCount: number
  // The last National Dex number in its game; null when it takes any Pokémon.
  maxSpeciesId: number | null
}

export interface PokedexProgress {
  caught: number
  total: number
  caughtSpeciesIds: number[]
}

export type TradeStatus = 'Pending' | 'Completed' | 'Rejected' | 'Cancelled' | 'Expired' | 'Failed'

export interface TradedPokemon {
  pokemonId: string
  speciesId: number
  speciesName: string
  nickname: string | null
  level: number
  isShiny: boolean
}

export interface Trade {
  id: string
  // Outgoing: I proposed it. Incoming: I received it.
  direction: 'Outgoing' | 'Incoming'
  status: TradeStatus
  otherTrainerId: string
  otherTrainerName: string
  // Offered is always the proposer's Pokémon, requested the recipient's.
  offered: TradedPokemon
  requested: TradedPokemon
  createdOnUtc: string
  expiresOnUtc: string
  resolvedOnUtc: string | null
  failureReason: string | null
}
