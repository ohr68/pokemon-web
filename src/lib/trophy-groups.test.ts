import { describe, expect, it } from 'vitest'
import type { Trophy } from '@/api/pokehub/progression.ts'
import { groupTrophies, orderTrophies, trophyPlace } from './trophy-groups.ts'

const trophy = (code: string, extra: Partial<Trophy> = {}): Trophy => ({
  code,
  name: code,
  description: '',
  tier: 'bronze',
  progress: 0,
  target: 1,
  earnedOnUtc: null,
  ...extra
})

const fireRed = { gameId: 'g1', gameName: 'FireRed' }
const emerald = { gameId: 'g2', gameName: 'Emerald' }

describe('groupTrophies', () => {
  it('puts each trophy in one tab', () => {
    const tabs = groupTrophies([
      trophy('general'),
      trophy('hub', { isSpecific: true }),
      trophy('cross', { isCrossGame: true }),
      trophy('fr-goal', fireRed),
      trophy('fr-special', { ...fireRed, isSpecific: true }),
      trophy('em-goal', emerald)
    ])

    expect(tabs.map((t) => t.label)).toEqual(['Geral', 'Entre jogos', 'Emerald', 'FireRed'])
    expect(tabs.reduce((sum, tab) => sum + tab.total, 0)).toBe(6)

    const red = tabs.find((t) => t.label === 'FireRed')!
    expect(red.sections.map((s) => s.title)).toEqual(['Objetivos do jogo', 'Especiais'])
  })

  it('counts what was earned in each tab', () => {
    const tabs = groupTrophies([
      trophy('a', { ...fireRed, earnedOnUtc: '2026-11-23T12:00:00Z' }),
      trophy('b', fireRed)
    ])

    expect(tabs).toHaveLength(1)
    expect(tabs[0]).toMatchObject({ label: 'FireRed', earned: 1, total: 2 })
  })

  it('leaves out empty sections', () => {
    const [tab] = groupTrophies([trophy('general')])

    expect(tab.sections.map((s) => s.key)).toEqual(['journey'])
  })
})

describe('orderTrophies', () => {
  it('shows the newest earned, then the closest to done', () => {
    const ordered = orderTrophies([
      trophy('far', { progress: 1, target: 10 }),
      trophy('old', { earnedOnUtc: '2026-01-01T00:00:00Z' }),
      trophy('close', { progress: 9, target: 10 }),
      trophy('new', { earnedOnUtc: '2026-02-01T00:00:00Z' })
    ])

    expect(ordered.map((t) => t.code)).toEqual(['new', 'old', 'close', 'far'])
  })
})

describe('trophyPlace', () => {
  it('names where a trophy belongs', () => {
    expect(trophyPlace(trophy('a', fireRed))).toBe('FireRed')
    expect(trophyPlace(trophy('b', { isCrossGame: true }))).toBe('Entre jogos')
    expect(trophyPlace(trophy('c', { isSpecific: true }))).toBe('Hub')
    expect(trophyPlace(trophy('d'))).toBeNull()
  })
})
