import type { Trophy } from '@/api/pokehub/progression.ts'
import { shortGameName } from '@/lib/game-names.ts'

export interface TrophySection {
  key: string
  title: string
  trophies: Trophy[]
}

export interface TrophyTab {
  key: string
  label: string
  earned: number
  total: number
  sections: TrophySection[]
}

// Earned trophies first (newest first), then the ones still to earn, closest first.
export function orderTrophies (trophies: Trophy[]) {
  const earned = trophies.filter((t) => t.earnedOnUtc).sort((a, b) => b.earnedOnUtc!.localeCompare(a.earnedOnUtc!))
  const locked = trophies.filter((t) => !t.earnedOnUtc).sort((a, b) => b.progress / b.target - a.progress / a.target)
  return [...earned, ...locked]
}

export function countEarned (trophies: Trophy[]) {
  return trophies.filter((t) => t.earnedOnUtc).length
}

// Where a trophy belongs, for a notification to name it. General trophies have no place.
export function trophyPlace (trophy: Trophy) {
  if (trophy.isCrossGame) return 'Entre jogos'
  if (trophy.gameId) return trophy.gameName ? shortGameName(trophy.gameName) : 'Jogo'
  if (trophy.isSpecific) return 'Hub'
  return null
}

function createTab (key: string, label: string, sections: Array<Omit<TrophySection, 'key'> & { key: string }>): TrophyTab {
  const filled = sections
    .filter((section) => section.trophies.length > 0)
    .map((section) => ({ ...section, trophies: orderTrophies(section.trophies) }))
  const all = filled.flatMap((section) => section.trophies)

  return { key, label, earned: countEarned(all), total: all.length, sections: filled }
}

// One tab for the whole journey, one for what connects games and one for each game.
export function groupTrophies (trophies: Trophy[]): TrophyTab[] {
  const general = trophies.filter((t) => !t.gameId && !t.isCrossGame && !t.isSpecific)
  const hub = trophies.filter((t) => !t.gameId && t.isSpecific)
  const crossGame = trophies.filter((t) => t.isCrossGame)
  const inGames = trophies.filter((t) => t.gameId)

  const gameIds = [...new Set(inGames.map((t) => t.gameId!))]

  const games = gameIds
    .map((gameId) => {
      const own = inGames.filter((t) => t.gameId === gameId)

      return createTab(gameId, own[0].gameName ? shortGameName(own[0].gameName) : 'Jogo', [
        { key: 'goals', title: 'Objetivos do jogo', trophies: own.filter((t) => !t.isSpecific) },
        { key: 'specific', title: 'Especiais', trophies: own.filter((t) => t.isSpecific) }
      ])
    })
    .sort((a, b) => a.label.localeCompare(b.label))

  return [
    createTab('general', 'Geral', [
      { key: 'journey', title: 'Sua jornada', trophies: general },
      { key: 'hub', title: 'No hub', trophies: hub }
    ]),
    createTab('cross-game', 'Entre jogos', [
      { key: 'connected', title: 'Conecte seus jogos', trophies: crossGame }
    ]),
    ...games
  ].filter((tab) => tab.total > 0)
}
