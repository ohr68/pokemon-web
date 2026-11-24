import { AxiosError, AxiosHeaders } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GameConnection } from '@/lib/game-connection.ts'
import { catchKeyFor } from './save-sync.ts'
import { encodePk3 } from './pk3.ts'
import { readGen3Save } from './save-reader.ts'
import { Gen3SaveWriter } from './save-writer.ts'
import { encodeText } from './text.ts'
import { beginTransfer, settlePendingTransfer, TransferSettleError } from './transfer-journal.ts'

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }))

const gameNamed = (slug: string) => ({ slug, name: slug, api: { get: api.get, post: api.post }, storageKey: (key: string) => `${slug}.${key}` }) as unknown as GameConnection
const fireRed = gameNamed('firered')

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

// A save with one Pokémon in the first PC slot.
function saveWithPidgey () {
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

const PIDGEY = catchKeyFor({ personality: 1234, originalTrainerId: TRAINER_ID })
const ELSEWHERE = 'gen3-00000001-00000002'

const refused = () => new AxiosError('refused', '400', undefined, undefined, {
  status: 400, statusText: 'Bad Request', data: {}, headers: {}, config: { headers: new AxiosHeaders() }
})

const storage = new Map<string, string>()

describe('settlePendingTransfer', () => {
  beforeEach(() => {
    storage.clear()
    api.get.mockReset()
    api.post.mockReset().mockResolvedValue({ data: null })
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key)
    })
  })

  afterEach(() => vi.unstubAllGlobals())

  const begin = (save: ArrayBuffer, transfer: Parameters<typeof beginTransfer>[2]) => beginTransfer(fireRed, readGen3Save(save), transfer)

  it('does nothing when no transfer was cut short', async () => {
    expect(await settlePendingTransfer(fireRed, saveWithPidgey())).toBeNull()
    expect(api.post).not.toHaveBeenCalled()
  })

  it('puts a withdrawn Pokémon the save still holds back inside the game', async () => {
    const save = saveWithPidgey()
    begin(save, { kind: 'withdraw', catchKeys: [PIDGEY, ELSEWHERE] })

    expect(await settlePendingTransfer(fireRed, save)).toEqual({ kind: 'withdraw', fixed: 1 })
    expect(api.post).toHaveBeenCalledWith('game/save/withdrawals/cancel', { catchKeys: [PIDGEY], presentCatchKeys: [PIDGEY] })
    expect(await settlePendingTransfer(fireRed, save)).toBeNull()
  })

  it('keeps each game\'s transfer apart', async () => {
    const save = saveWithPidgey()
    begin(save, { kind: 'withdraw', catchKeys: [PIDGEY] })

    expect(await settlePendingTransfer(gameNamed('leafgreen'), save)).toBeNull()
    expect(await settlePendingTransfer(fireRed, save)).toEqual({ kind: 'withdraw', fixed: 1 })
  })

  it('leaves a withdrawal alone once the Pokémon left the save', async () => {
    const save = emptySave()
    begin(save, { kind: 'withdraw', catchKeys: [PIDGEY] })

    expect(await settlePendingTransfer(fireRed, save)).toEqual({ kind: 'withdraw', fixed: 0 })
    expect(api.post).not.toHaveBeenCalled()
  })

  it('queues a delivery that never reached the save again, unless it is still waiting', async () => {
    const save = saveWithPidgey()
    begin(save, {
      kind: 'deliver',
      deliveries: [
        { pokemonId: 'in-save', catchKey: PIDGEY },
        { pokemonId: 'recorded', catchKey: 'gen3-0000000a-0000000b' },
        { pokemonId: 'never-recorded', catchKey: 'gen3-0000000c-0000000d' }
      ]
    })
    api.get.mockResolvedValue({ data: [{ id: 'never-recorded' }] })

    expect(await settlePendingTransfer(fireRed, save)).toEqual({ kind: 'deliver', fixed: 1 })
    expect(api.post).toHaveBeenCalledWith('game/save/redeliveries', { pokemonIds: ['recorded'], presentCatchKeys: [PIDGEY] })
  })

  it('gives up with a message when PokeHub refuses, so it does not retry forever', async () => {
    const save = saveWithPidgey()
    begin(save, { kind: 'withdraw', catchKeys: [PIDGEY] })
    api.post.mockRejectedValue(refused())

    await expect(settlePendingTransfer(fireRed, save)).rejects.toBeInstanceOf(TransferSettleError)
    expect(await settlePendingTransfer(fireRed, save)).toBeNull()
  })

  it('keeps the transfer for next time when PokeHub is unreachable', async () => {
    const save = saveWithPidgey()
    begin(save, { kind: 'withdraw', catchKeys: [PIDGEY] })
    api.post.mockRejectedValueOnce(new AxiosError('Network Error'))

    await expect(settlePendingTransfer(fireRed, save)).rejects.not.toBeInstanceOf(TransferSettleError)
    expect(await settlePendingTransfer(fireRed, save)).toEqual({ kind: 'withdraw', fixed: 1 })
  })
})
