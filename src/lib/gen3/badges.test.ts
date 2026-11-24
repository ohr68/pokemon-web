import { describe, expect, it } from 'vitest'
import { findBadgeSet, HOENN_BADGES, KANTO_BADGES } from './badges.ts'

describe('findBadgeSet', () => {
  it('tells the region from the badges earned', () => {
    expect(findBadgeSet(['boulder'], 8)).toBe(KANTO_BADGES)
    expect(findBadgeSet(['stone', 'knuckle'], 8)).toBe(HOENN_BADGES)
  })

  it("can't tell before the first badge, or for another game's badges", () => {
    expect(findBadgeSet([], 8)).toBeNull()
    expect(findBadgeSet(['zephyr'], 8)).toBeNull()
  })
})
