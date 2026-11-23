import { describe, expect, it } from 'vitest'
import { lastSaveWarning } from './last-save.ts'

const at = new Date(2026, 10, 23, 9, 0)
const after = (minutes: number) => new Date(at.getTime() + minutes * 60_000)

describe('lastSaveWarning', () => {
  it('says nothing while the game is closed', () => {
    expect(lastSaveWarning(null, at)).toBeNull()
  })

  it('is calm right after a save', () => {
    expect(lastSaveWarning(at, after(0.5))?.isRisky).toBe(false)
  })

  it('says how much play a restart would lose', () => {
    const warning = lastSaveWarning(at, after(12))
    expect(warning?.isRisky).toBe(true)
    expect(warning?.text).toContain('12 min')
  })
})
