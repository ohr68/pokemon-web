import { describe, expect, it } from 'vitest'
import { matchesSearch } from './search-name.ts'

describe('matchesSearch', () => {
  it('matches everything when empty', () => {
    expect(matchesSearch('  ', 'pikachu', 25)).toBe(true)
  })

  it('ignores case, accents, spaces and hyphens', () => {
    expect(matchesSearch('MR MIME', 'mr-mime', 122)).toBe(true)
    expect(matchesSearch('poke ball', 'Poké Ball', 4)).toBe(true)
  })

  it('finds part of a name', () => {
    expect(matchesSearch('char', 'charizard', 6)).toBe(true)
    expect(matchesSearch('char', 'squirtle', 7)).toBe(false)
  })

  it('finds an exact number, with or without leading zeros', () => {
    expect(matchesSearch('025', 'pikachu', 25)).toBe(true)
    expect(matchesSearch('2', 'pikachu', 25)).toBe(false)
  })
})
