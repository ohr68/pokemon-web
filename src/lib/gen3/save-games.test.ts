import { describe, expect, it } from 'vitest'
import { ensureSaveFamily, hasSaveSupport, isFromOtherGame, readsSaveOf } from './save-games.ts'

describe('readsSaveOf', () => {
  it('reads a listed game\'s save, in any region', () => {
    expect(readsSaveOf('firered', 'BPRE')).toBe(true)
    expect(readsSaveOf('firered', 'BPRS')).toBe(true)
    expect(readsSaveOf('leafgreen', 'BPGE')).toBe(true)
  })

  it('needs the ROM to be that game', () => {
    expect(readsSaveOf('firered', 'BPGE')).toBe(false)
    expect(readsSaveOf('leafgreen', 'BPRE')).toBe(false)
    expect(readsSaveOf('sandbox', 'BPRE')).toBe(false)
  })
})

describe('isFromOtherGame', () => {
  it('compares the Pokémon\'s origin with the game', () => {
    expect(isFromOtherGame('firered', { originGame: 4 })).toBe(false)
    expect(isFromOtherGame('firered', { originGame: 5 })).toBe(true)
    expect(isFromOtherGame('firered', { originGame: 3 })).toBe(true)
    expect(isFromOtherGame('leafgreen', { originGame: 5 })).toBe(false)
    expect(isFromOtherGame('leafgreen', { originGame: 4 })).toBe(true)
  })

  it('treats every Pokémon as foreign in a game it doesn\'t know', () => {
    expect(isFromOtherGame('sandbox', { originGame: 4 })).toBe(true)
  })
})

describe('hasSaveSupport', () => {
  it('names the games whose bag can take shop items', () => {
    expect(hasSaveSupport('firered')).toBe(true)
    expect(hasSaveSupport('leafgreen')).toBe(true)
    expect(hasSaveSupport('sandbox')).toBe(false)
  })
})

describe('ensureSaveFamily', () => {
  it('takes a save from the game\'s own family', () => {
    expect(() => ensureSaveFamily('firered', 'frlg')).not.toThrow()
    expect(() => ensureSaveFamily('leafgreen', 'frlg')).not.toThrow()
  })

  it('refuses a Ruby save in FireRed, naming both families', () => {
    expect(() => ensureSaveFamily('firered', 'rs')).toThrow('Esse save é de Ruby/Sapphire, e este jogo usa saves de FireRed/LeafGreen.')
  })
})
