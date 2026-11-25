import { beforeEach, describe, expect, it, vi } from 'vitest'
import { applyPending } from './apply-pending.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'
import type { GameConnection } from '@/lib/game-connection.ts'

const mocks = vi.hoisted(() => ({
  waiting: vi.fn(),
  items: vi.fn(),
  mark: vi.fn(),
  bag: vi.fn(),
  backUp: vi.fn(),
  deliver: vi.fn(),
  finish: vi.fn(),
  settle: vi.fn()
}))

vi.mock('@/api/pokehub/economy.ts', () => ({ fetchAwaitingItems: mocks.items, markItemsDelivered: mocks.mark }))
vi.mock('@/lib/gen3/bag.ts', () => ({ addItemsToBag: mocks.bag }))
vi.mock('@/lib/gen3/save-sync.ts', () => ({ backUpSave: mocks.backUp }))
vi.mock('@/lib/gen3/box-transfer.ts', () => ({ deliverToGame: mocks.deliver, getAwaitingDelivery: mocks.waiting }))
vi.mock('@/lib/gen3/save-reader.ts', () => ({ readGen3Save: () => ({ layout: { family: 'frlg' } }) }))
vi.mock('@/lib/gen3/transfer-journal.ts', () => ({ finishTransfer: mocks.finish }))
vi.mock('./settle-transfer.ts', () => ({ settleTransfer: mocks.settle }))

const before = new ArrayBuffer(1)
const withPokemon = new ArrayBuffer(2)
const withItems = new ArrayBuffer(3)
const item = { id: 'i', itemId: 1, itemName: 'potion', pocket: 'items', quantity: 1 }

function game () {
  return { getSave: vi.fn().mockResolvedValue(before), restoreSave: vi.fn().mockResolvedValue(undefined) }
}

const fireRed = { slug: 'firered' } as GameConnection
const run = (g: ReturnType<typeof game>, deadline?: number) => applyPending(fireRed, g as unknown as GbaEmulatorHandle, deadline)

describe('applyPending', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.waiting.mockResolvedValue([{ id: 'p' }])
    mocks.items.mockResolvedValue([item])
    mocks.deliver.mockResolvedValue({ save: withPokemon, delivered: [{ id: 'p' }], notDelivered: [] })
    mocks.bag.mockReturnValue({ save: withItems, added: [item], notAdded: [] })
    mocks.backUp.mockResolvedValue({})
    mocks.mark.mockResolvedValue(undefined)
    mocks.settle.mockResolvedValue(false)
  })

  it('puts Pokémon and items in with one restart, backed up before and after', async () => {
    const g = game()
    const result = await run(g)

    expect(result.restarted).toBe(true)
    expect(mocks.bag).toHaveBeenCalledWith(withPokemon, [item], 'frlg')
    expect(g.restoreSave).toHaveBeenCalledTimes(1)
    expect(g.restoreSave).toHaveBeenCalledWith(withItems)
    expect(mocks.backUp).toHaveBeenNthCalledWith(1, fireRed, before)
    expect(mocks.backUp).toHaveBeenNthCalledWith(2, fireRed, withItems, 'Depois de uma entrega')
    expect(mocks.mark).toHaveBeenCalledWith(['i'])
    expect(mocks.finish).toHaveBeenCalledTimes(1)
  })

  it('does not restart with nothing waiting', async () => {
    mocks.waiting.mockResolvedValue([])
    mocks.items.mockResolvedValue([])
    const g = game()

    expect((await run(g)).restarted).toBe(false)
    expect(g.restoreSave).not.toHaveBeenCalled()
    expect(mocks.backUp).not.toHaveBeenCalled()
  })

  it('does not restart when nothing fit', async () => {
    mocks.deliver.mockResolvedValue({ save: withPokemon, delivered: [], notDelivered: [{ pokemon: { id: 'p' }, reason: 'x' }] })
    mocks.bag.mockReturnValue({ save: withItems, added: [], notAdded: [{ item, reason: 'x' }] })
    const g = game()

    expect((await run(g)).restarted).toBe(false)
    expect(g.restoreSave).not.toHaveBeenCalled()
  })

  it('changes nothing once the player may be playing', async () => {
    const g = game()

    expect((await run(g, Date.now() - 1)).restarted).toBe(false)
    expect(mocks.deliver).not.toHaveBeenCalled()
    expect(g.restoreSave).not.toHaveBeenCalled()
  })

  it('settles against the real save when the game fails to restart', async () => {
    const g = game()
    g.restoreSave.mockRejectedValue(new Error('restart failed'))

    await expect(run(g)).rejects.toThrow('restart failed')
    expect(mocks.settle).toHaveBeenLastCalledWith(fireRed, before)
    expect(mocks.finish).not.toHaveBeenCalled()
    expect(mocks.mark).not.toHaveBeenCalled()
  })

  it('still counts as applied when only the last backup fails', async () => {
    mocks.backUp.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('offline'))

    expect(await run(game())).toMatchObject({ restarted: true, backedUp: false })
  })
})
