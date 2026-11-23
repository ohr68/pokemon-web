import type { Trophy } from '@/api/pokehub/progression.ts'

const storageKey = (userId: string) => `pokehub.seenTrophies.${userId}`

// Trophies earned since this browser last looked. With no record yet there's nothing to
// announce: a first visit shouldn't replay every trophy the trainer already has.
export function findNewTrophies (trophies: Trophy[], seen: Set<string> | null): Trophy[] {
  if (!seen) return []

  return trophies.filter((trophy) => trophy.earnedOnUtc !== null && !seen.has(trophy.code))
}

export function readSeenTrophies (userId: string): Set<string> | null {
  try {
    const text = localStorage.getItem(storageKey(userId))
    return text ? new Set(JSON.parse(text) as string[]) : null
  } catch {
    return null
  }
}

export function markTrophiesSeen (userId: string, trophies: Trophy[]) {
  const earned = trophies.filter((trophy) => trophy.earnedOnUtc !== null).map((trophy) => trophy.code)

  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(earned))
  } catch {
    // Without storage, notifications simply start over on the next visit.
  }
}
