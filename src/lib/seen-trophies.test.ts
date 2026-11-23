import { describe, expect, it } from 'vitest'
import type { Trophy } from '@/api/pokehub/progression.ts'
import { findNewTrophies } from './seen-trophies.ts'

const trophy = (code: string, earned: boolean): Trophy => ({
  code,
  name: code,
  description: '',
  tier: 'bronze',
  progress: earned ? 1 : 0,
  target: 1,
  earnedOnUtc: earned ? '2026-11-23T12:00:00Z' : null
})

describe('findNewTrophies', () => {
  it('announces nothing on the first visit', () => {
    expect(findNewTrophies([trophy('a', true)], null)).toEqual([])
  })

  it('finds only trophies earned since the last look', () => {
    const found = findNewTrophies([trophy('a', true), trophy('b', true), trophy('c', false)], new Set(['a']))
    expect(found.map((t) => t.code)).toEqual(['b'])
  })
})
