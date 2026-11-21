import { pokehubApi } from '@/lib/pokehub-api.ts'

export type XpReason = 'chose_starter' | 'caught_pokemon' | 'caught_shiny' | 'new_species' | 'traded' | 'evolved'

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
  trophies: number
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
}

export async function fetchMyTrophies (): Promise<Trophy[]> {
  return (await pokehubApi.get<Trophy[]>('progression/me/trophies')).data
}

export async function fetchMyLevel (): Promise<TrainerLevel> {
  return (await pokehubApi.get<TrainerLevel>('progression/me')).data
}
