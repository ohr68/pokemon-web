import { describe, expect, it } from 'vitest'
import { ensureSaveFamily, ensureTransfers, hasSaveSupport, isFromOtherGame, originOf, portSaveFileOf, readsSaveOf, saveFamilyOf, takesShopItems, transfersPokemonOf } from './save-games.ts'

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

describe('Ruby', () => {
  it('is read from its own ROM and family, and marks its catches as Ruby\'s', () => {
    expect(readsSaveOf('ruby', 'AXVE')).toBe(true)
    expect(readsSaveOf('ruby', 'BPRE')).toBe(false)
    expect(readsSaveOf('pokemon-ruby', 'AXVE')).toBe(true)
    expect(takesShopItems('pokemon-firered')).toBe(true)
    expect(isFromOtherGame('ruby', { originGame: 2 })).toBe(false)
    expect(isFromOtherGame('ruby', { originGame: 4 })).toBe(true)
    expect(() => ensureSaveFamily('ruby', 'rs')).not.toThrow()
    expect(() => ensureSaveFamily('ruby', 'frlg')).toThrow()
  })

  it('moves Pokémon in and out and takes shop items, like the other games', () => {
    expect(transfersPokemonOf('ruby')).toBe(true)
    expect(() => ensureTransfers('ruby')).not.toThrow()
    expect(takesShopItems('ruby')).toBe(true)
    expect(takesShopItems('sandbox')).toBe(false)
    expect(() => ensureTransfers('sandbox')).toThrow(/nenhum Pokémon/)
  })

  it('creates Pokémon as met in its own region', () => {
    expect(originOf('ruby')).toEqual({ originGame: 2, metLocation: 0x00 })
    expect(originOf('firered')).toEqual({ originGame: 4, metLocation: 0x58 })
  })
})

describe('Sapphire', () => {
  it('reads Ruby/Sapphire saves from its own ROM, and tells its catches from Ruby\'s', () => {
    expect(readsSaveOf('pokemon-sapphire', 'AXPE')).toBe(true)
    expect(readsSaveOf('sapphire', 'AXVE')).toBe(false)
    expect(isFromOtherGame('sapphire', { originGame: 1 })).toBe(false)
    expect(isFromOtherGame('sapphire', { originGame: 2 })).toBe(true)
    expect(() => ensureSaveFamily('sapphire', 'rs')).not.toThrow()
    expect(() => ensureSaveFamily('sapphire', 'frlg')).toThrow()
  })

  it('moves Pokémon, takes shop items and creates them as met in Littleroot', () => {
    expect(transfersPokemonOf('sapphire')).toBe(true)
    expect(takesShopItems('sapphire')).toBe(true)
    expect(originOf('sapphire')).toEqual({ originGame: 1, metLocation: 0x00 })
  })
})

describe('Emerald', () => {
  it('reads its own saves', () => {
    expect(readsSaveOf('pokemon-emerald', 'BPEE')).toBe(true)
    expect(hasSaveSupport('emerald')).toBe(true)
    expect(saveFamilyOf('pokemon-emerald')).toBe('e')
    expect(isFromOtherGame('emerald', { originGame: 3 })).toBe(false)
    expect(isFromOtherGame('emerald', { originGame: 2 })).toBe(true)
    expect(() => ensureSaveFamily('emerald', 'e')).not.toThrow()
    expect(() => ensureSaveFamily('emerald', 'rs')).toThrow('Esse save é de Ruby/Sapphire, e este jogo usa saves de Emerald.')
    expect(() => ensureSaveFamily('ruby', 'e')).toThrow('Esse save é de Emerald, e este jogo usa saves de Ruby/Sapphire.')
  })

  it('moves Pokémon, takes shop items and creates them as met in Littleroot', () => {
    expect(transfersPokemonOf('emerald')).toBe(true)
    expect(takesShopItems('emerald')).toBe(true)
    expect(() => ensureTransfers('emerald')).not.toThrow()
    expect(originOf('emerald')).toEqual({ originGame: 3, metLocation: 0x00 })
  })
})

describe('3DS ports', () => {
  it('names the save file the console keeps', () => {
    expect(portSaveFileOf('twin-embers')).toBe('twinembers.sav')
    expect(portSaveFileOf('emerald-3ds')).toBe('emerald3ds.sav')
    expect(portSaveFileOf('firered')).toBeNull()
  })

  it('reads them like the game they port, and writes nothing into them yet', () => {
    expect(saveFamilyOf('twin-embers')).toBe('frlg')
    expect(saveFamilyOf('emerald-3ds')).toBe('e')
    expect(isFromOtherGame('twin-embers', { originGame: 4 })).toBe(false)
    expect(isFromOtherGame('emerald-3ds', { originGame: 3 })).toBe(false)
    expect(transfersPokemonOf('twin-embers')).toBe(false)
    expect(takesShopItems('emerald-3ds')).toBe(false)
  })
})
