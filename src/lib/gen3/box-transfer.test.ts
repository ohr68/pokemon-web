import { beforeEach, describe, expect, it, vi } from 'vitest'
import { addItemsToBag, readPocket } from './bag.ts'
import { encodePk3 } from './pk3.ts'
import { deliverToGame, type AwaitingDelivery } from './box-transfer.ts'
import { readGen3Save } from './save-reader.ts'
import { Gen3SaveWriter } from './save-writer.ts'
import { encodeText } from './text.ts'
import type { GameConnection } from '@/lib/game-connection.ts'

const api = vi.hoisted(() => ({ fireGet: vi.fn(), firePost: vi.fn(), hubGet: vi.fn() }))

vi.mock('@/lib/pokehub-api.ts', () => ({ pokehubApi: { get: api.hubGet } }))

const fireRed = { slug: 'firered', name: 'Pokémon FireRed', api: { get: api.fireGet, post: api.firePost }, storageKey: (key: string) => `firered.${key}` } as unknown as GameConnection

const TRAINER_ID = ((54321 << 16) | 12345) >>> 0

function emptySave (): ArrayBuffer {
  const file = new Uint8Array(0x20000)
  const view = new DataView(file.buffer)

  for (let id = 0; id < 14; id++) {
    const offset = id * 0x1000
    view.setUint16(offset + 0xFF4, id, true)
    view.setUint32(offset + 0xFF8, 0x08012025, true)
    view.setUint32(offset + 0xFFC, 1, true)
  }

  file.set(encodeText('RED', 8), 0)
  view.setUint32(0x0A, TRAINER_ID, true)
  // FireRed's game code.
  view.setUint32(0xAC, 1, true)

  return file.buffer
}

function saveWithFirstSlotTaken () {
  const writer = new Gen3SaveWriter(emptySave())
  writer.setSlot(0, encodePk3({
    personality: 1234,
    originalTrainerId: TRAINER_ID,
    originalTrainerName: 'RED',
    originalTrainerIsFemale: false,
    nickname: 'PIDGEY',
    gen3Species: 16,
    experience: 135,
    friendship: 70,
    moves: [{ id: 33, pp: 35 }],
    ivs: [1, 2, 3, 4, 5, 6],
    metLevel: 5,
    metLocation: 0x58,
    originGame: 4
  }))

  return writer.toArrayBuffer()
}

const waiting = (id: string, speciesId: number, nickname: string | null): AwaitingDelivery => ({
  id,
  speciesId,
  speciesName: speciesId === 7 ? 'squirtle' : 'mew',
  nickname,
  level: 5,
  isShiny: false,
  isOriginalTrainer: true,
  originalTrainerId: 'trainer',
  originalTrainerName: 'RED',
  gameDataFormat: null,
  gameData: null
})

describe('deliverToGame', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.firePost.mockResolvedValue({ data: null })
    api.hubGet.mockResolvedValue({
      data: {
        species: [{ speciesId: 7, gen3Index: 7, name: 'squirtle', growthRate: 'medium-slow', levelUpMoves: [] }],
        moves: [],
        growthRates: { 'medium-slow': [0, 9, 57, 96, 135] }
      }
    })
  })

  it('reports the box and slot each Pokémon landed in', async () => {
    api.fireGet.mockResolvedValue({ data: [waiting('a', 7, 'SHELLY'), waiting('b', 7, null), waiting('c', 151, null)] })

    const result = await deliverToGame(fireRed, saveWithFirstSlotTaken())

    expect(result.delivered.map(({ id, box, slot }) => ({ id, box, slot }))).toEqual([
      { id: 'a', box: 1, slot: 2 },
      { id: 'b', box: 1, slot: 3 }
    ])
    expect(result.notDelivered.map((n) => n.pokemon.id)).toEqual(['c'])

    const inSave = readGen3Save(result.save).pokemon.filter((p) => p.location === 'box').map((p) => p.boxSlot)
    expect(inSave).toEqual([0, 1, 2])
  })

  it('marks a Pokémon PokeHub creates as caught in the game it goes to', async () => {
    api.fireGet.mockResolvedValue({ data: [waiting('a', 7, null)] })
    const leafGreen = { ...fireRed, slug: 'leafgreen', name: 'Pokémon LeafGreen' } as GameConnection

    const result = await deliverToGame(leafGreen, saveWithFirstSlotTaken())
    const delivered = readGen3Save(result.save).pokemon.find((p) => p.boxSlot === 1)

    expect(delivered?.originGame).toBe(5)
  })

  it('delivers into a Ruby save, as a Pokémon caught in Ruby', async () => {
    api.fireGet.mockResolvedValue({ data: [waiting('a', 7, null)] })
    const ruby = { ...fireRed, slug: 'pokemon-ruby', name: 'Ruby (GBA)' } as GameConnection
    const save = saveWithFirstSlotTaken()
    // Ruby/Sapphire's game code.
    new DataView(save).setUint32(0xAC, 0, true)

    const result = await deliverToGame(ruby, save)
    const delivered = readGen3Save(result.save).pokemon.find((p) => p.boxSlot === 1)

    expect(readGen3Save(result.save).layout.family).toBe('rs')
    expect(delivered?.originGame).toBe(2)
  })

  it('refuses to deliver a FireRed save into Ruby', async () => {
    api.fireGet.mockResolvedValue({ data: [waiting('a', 7, null)] })
    const ruby = { ...fireRed, slug: 'pokemon-ruby', name: 'Ruby (GBA)' } as GameConnection

    await expect(deliverToGame(ruby, saveWithFirstSlotTaken())).rejects.toThrow(/Ruby\/Sapphire/)
    expect(api.firePost).not.toHaveBeenCalled()
  })

  it('keeps a delivered Pokémon when items go into the same save', async () => {
    api.fireGet.mockResolvedValue({ data: [waiting('a', 7, 'SHELLY')] })
    const save = saveWithFirstSlotTaken()

    const delivery = await deliverToGame(fireRed, save)
    const { save: both } = addItemsToBag(delivery.save, [{ id: 'i', itemId: 13, itemName: 'potion', pocket: 'items', quantity: 3 }])

    expect(readGen3Save(both).pokemon.filter((p) => p.location === 'box').map((p) => p.boxSlot)).toEqual([0, 1])
    expect(readPocket(both, 'items')).toEqual([{ itemId: 13, quantity: 3 }])
  })
})
