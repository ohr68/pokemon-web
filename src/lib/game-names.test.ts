import { describe, expect, it } from 'vitest'
import { shortGameName } from './game-names.ts'

describe('shortGameName', () => {
  it('drops the leading Pokémon', () => {
    expect(shortGameName('Pokémon FireRed')).toBe('FireRed')
    expect(shortGameName('Pokemon LeafGreen')).toBe('LeafGreen')
  })

  it('keeps names without it, and a name that is only the word', () => {
    expect(shortGameName('Game Sandbox')).toBe('Game Sandbox')
    expect(shortGameName('Pokémon')).toBe('Pokémon')
  })
})
