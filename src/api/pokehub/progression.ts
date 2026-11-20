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
  recentXp: XpEntry[]
}

export async function fetchMyLevel (): Promise<TrainerLevel> {
  return (await pokehubApi.get<TrainerLevel>('progression/me')).data
}
