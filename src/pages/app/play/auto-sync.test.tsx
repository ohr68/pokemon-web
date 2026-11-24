import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RefObject } from 'react'
import { holdSave, isSaveBusy } from '@/lib/gen3/save-lock.ts'
import { AutoSync } from './auto-sync.tsx'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'

vi.mock('@/lib/pokehub-api.ts', () => ({ getProblem: () => null }))
vi.mock('@/lib/gen3/save-reader.ts', () => ({
  findLatestSlot: (save: ArrayBuffer) => (new Uint8Array(save)[0] === 0xFF ? null : {})
}))

const SETTLE = 3_000
const BUSY_RETRY = 5_000
const FAILURE_RETRY = 60_000
const bytes = (value: number) => new Uint8Array([value, 1, 2]).buffer

const storage = new Map<string, string>()

function setup (getSave: () => Promise<ArrayBuffer>, isRunning = true) {
  const onSync = vi.fn().mockResolvedValue(undefined)
  const onOutcome = vi.fn()
  const listeners = new Set<() => void>()
  const emulator = {
    current: {
      getSave,
      onSaveChanged: (listener: () => void) => {
        listeners.add(listener)
        return () => listeners.delete(listener)
      }
    }
  } as unknown as RefObject<GbaEmulatorHandle | null>

  render(<AutoSync emulator={emulator} storageKey='firered.autoSync.u' isRunning={isRunning} onSync={onSync} onOutcome={onOutcome} />)

  return { onSync, onOutcome, listeners, gameSaved: () => listeners.forEach((listener) => listener()) }
}

const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })

describe('AutoSync', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    storage.clear()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value)
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('is on by default and syncs the save the game opened with', async () => {
    const { onSync } = setup(() => Promise.resolve(bytes(1)))

    await advance(SETTLE)
    expect(onSync).toHaveBeenCalledTimes(1)
    expect((screen.getByRole('checkbox') as HTMLInputElement).checked).toBe(true)
  })

  it('syncs when the game saves, and skips a notice with nothing new', async () => {
    let save = bytes(1)
    const { onSync, gameSaved } = setup(() => Promise.resolve(save))
    await advance(SETTLE)

    gameSaved()
    await advance(SETTLE)
    expect(onSync).toHaveBeenCalledTimes(1)

    save = bytes(2)
    gameSaved()
    await advance(SETTLE)
    expect(onSync).toHaveBeenCalledTimes(2)
  })

  it('reads the save only when told it changed', async () => {
    const getSave = vi.fn(() => Promise.resolve(bytes(1)))
    setup(getSave)
    await advance(SETTLE)
    const reads = getSave.mock.calls.length

    await advance(10 * 60_000)
    expect(getSave).toHaveBeenCalledTimes(reads)
  })

  it('waits while the save is still being written', async () => {
    let value = 0
    const { onSync } = setup(() => Promise.resolve(bytes(++value)))

    await advance(SETTLE)
    expect(onSync).not.toHaveBeenCalled()
  })

  it('tries again after something else was using the save', async () => {
    const release = holdSave()
    const { onSync } = setup(() => Promise.resolve(bytes(1)))

    await advance(SETTLE)
    expect(onSync).not.toHaveBeenCalled()

    release()
    await advance(BUSY_RETRY + SETTLE)
    expect(onSync).toHaveBeenCalledTimes(1)
  })

  it('checks again for a save noticed during a sync', async () => {
    let save = bytes(1)
    const { onSync, gameSaved } = setup(() => Promise.resolve(save))

    await advance(SETTLE / 2)
    gameSaved()
    await advance(SETTLE / 2)
    expect(onSync).toHaveBeenCalledTimes(1)

    save = bytes(2)
    gameSaved()
    await advance(SETTLE)
    expect(onSync).toHaveBeenCalledTimes(2)
  })

  it('holds the save while it reads it again, so a transfer waits for the sync', async () => {
    let busyDuringSecondRead: boolean | null = null
    let reads = 0
    setup(() => {
      if (++reads === 2) busyDuringSecondRead = isSaveBusy()
      return Promise.resolve(bytes(1))
    })

    await advance(SETTLE)
    expect(busyDuringSecondRead).toBe(true)
    expect(isSaveBusy()).toBe(false)
  })

  it('treats a blank save as no save, not a failure', async () => {
    const { onSync, onOutcome } = setup(() => Promise.resolve(new Uint8Array([0xFF, 0xFF, 0xFF]).buffer))

    await advance(SETTLE)
    expect(onSync).not.toHaveBeenCalled()
    expect(onOutcome).toHaveBeenLastCalledWith(expect.objectContaining({ kind: 'no-save' }))
  })

  it('treats a game with no save file as no save, and does not retry', async () => {
    const getSave = vi.fn(() => Promise.reject(new Error('The game has no save yet. Save in the game first.')))
    const { onOutcome } = setup(getSave)

    await advance(FAILURE_RETRY)
    expect(getSave).toHaveBeenCalledTimes(1)
    expect(onOutcome).toHaveBeenLastCalledWith(expect.objectContaining({ kind: 'no-save' }))
  })

  it('does nothing while the game is closed', async () => {
    const getSave = vi.fn(() => Promise.resolve(bytes(1)))
    const { onSync, listeners } = setup(getSave, false)

    await advance(FAILURE_RETRY)
    expect(listeners.size).toBe(0)
    expect(getSave).not.toHaveBeenCalled()
    expect(onSync).not.toHaveBeenCalled()
  })

  it('stops when turned off, and remembers it', async () => {
    const getSave = vi.fn(() => Promise.resolve(bytes(1)))
    const { listeners } = setup(getSave)
    await advance(SETTLE)

    fireEvent.click(screen.getByRole('checkbox'))
    await advance(0)

    expect(listeners.size).toBe(0)
    expect(storage.get('firered.autoSync.u')).toBe('off')
  })

  it('starts off when the player turned it off before', async () => {
    storage.set('firered.autoSync.u', 'off')
    const getSave = vi.fn(() => Promise.resolve(bytes(1)))
    setup(getSave)

    await advance(SETTLE)
    expect(getSave).not.toHaveBeenCalled()
  })

  it('shows a failure and tries again', async () => {
    const getSave = vi.fn().mockRejectedValueOnce(new Error('sem rede')).mockResolvedValue(bytes(1))
    const { onSync, onOutcome } = setup(getSave)

    await advance(0)
    expect(onOutcome).toHaveBeenLastCalledWith(expect.objectContaining({ kind: 'failed', message: 'sem rede' }))

    await advance(FAILURE_RETRY + SETTLE)
    expect(onSync).toHaveBeenCalledTimes(1)
    expect(onOutcome).toHaveBeenLastCalledWith(expect.objectContaining({ kind: 'synced' }))
  })
})
