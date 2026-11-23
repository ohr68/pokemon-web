import { pokehubApi } from '@/lib/pokehub-api.ts'

export type XpReason = 'chose_starter' | 'caught_pokemon' | 'caught_shiny' | 'new_species' | 'traded' | 'evolved' | 'earned_badge'

export interface XpEntry {
  reason: XpReason
  amount: number
  earnedOnUtc: string
}

export interface TrainerLevel {
  level: number
  totalXp: number
  // XP earned since reaching the current level, and what the level takes in all (null at the top).
  xpIntoLevel: number
  xpForNextLevel: number | null
  maxLevel: number
  stats: TrainerStats
  recentXp: XpEntry[]
}

export interface TrainerStats {
  catches: number
  shinyCatches: number
  speciesDiscovered: number
  trades: number
  evolutions: number
  badges: number
  trophies: number
}

export interface GameBadges {
  gameId: string
  gameName: string
  totalBadges: number
  badges: Array<{ code: string, name: string, earnedOnUtc: string }>
}

export async function fetchMyBadges (): Promise<GameBadges[]> {
  return (await pokehubApi.get<GameBadges[]>('progression/me/badges')).data
}

export interface PlayerGameStats {
  gameId: string
  gameName: string
  playTimeSeconds: number
  money: number
  pokedexSeen: number
  pokedexOwned: number
  // The game's own counters by name, such as steps or totalBattles.
  counters: Record<string, number>
  updatedOnUtc: string
}

export async function fetchMyGameStats (): Promise<PlayerGameStats[]> {
  return (await pokehubApi.get<PlayerGameStats[]>('games/me/stats')).data
}

export type TrophyTier = 'bronze' | 'silver' | 'gold'

export interface Trophy {
  code: string
  name: string
  description: string
  tier: TrophyTier
  // The trainer's count toward target, capped at it.
  progress: number
  target: number
  earnedOnUtc: string | null
  // The game a per-game or game-specific trophy belongs to.
  gameId?: string | null
  gameName?: string | null
  // It rewards what the trainer did across their games.
  isCrossGame?: boolean
  // A hand-made goal, for one game or for the hub.
  isSpecific?: boolean
}

export async function fetchMyTrophies (): Promise<Trophy[]> {
  return (await pokehubApi.get<Trophy[]>('progression/me/trophies')).data
}

export async function fetchMyLevel (): Promise<TrainerLevel> {
  return (await pokehubApi.get<TrainerLevel>('progression/me')).data
}
