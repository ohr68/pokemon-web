import { describe, expect, it } from 'vitest'
import { normalizePokedexSearch } from './pokedex-search.ts'

describe('normalizePokedexSearch', () => {
  it('reads a number however it was typed', () => {
    expect(normalizePokedexSearch('25')).toBe('25')
    expect(normalizePokedexSearch('025')).toBe('25')
    expect(normalizePokedexSearch(' #6 ')).toBe('6')
  })

  it('keeps a name as typed, without the spaces around it', () => {
    expect(normalizePokedexSearch(' char ')).toBe('char')
    expect(normalizePokedexSearch('Mr. Mime')).toBe('Mr. Mime')
  })

  it('sends nothing for an empty search', () => {
    expect(normalizePokedexSearch('   ')).toBeUndefined()
    expect(normalizePokedexSearch('#')).toBeUndefined()
  })
})
