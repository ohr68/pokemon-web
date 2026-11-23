import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RefObject } from 'react'
import { holdSave, isSaveBusy } from '@/lib/gen3/save-lock.ts'
import { AutoSync } from './auto-sync.tsx'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'

vi.mock('@/lib/pokehub-api.ts', () => ({ getProblem: () => null }))
vi.mock('@/lib/gen3/save-reader.ts', () => ({
  findLatestSlot: (save: ArrayBuffer) => (new Uint8Array(save)[0] === 0xFF ? null : {})
}))

const FIVE_MINUTES = 5 * 60_000
const SETTLE = 3_000
const bytes = (value: number) => new Uint8Array([value, 1, 2]).buffer

const storage = new Map<string, string>()

function setup (getSave: () => Promise<ArrayBuffer>, isRunning = true) {
  const onSync = vi.fn().mockResolvedValue(undefined)
  const emulator = { current: { getSave } } as unknown as RefObject<GbaEmulatorHandle | null>
  render(<AutoSync emulator={emulator} userId='u' isRunning={isRunning} onSync={onSync} />)
  return onSync
}

const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })

describe('AutoSync', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    storage.clear()
    storage.set('firered.autoSyncMinutes.u', '5')
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value)
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('syncs a new save once, then skips it until it changes', async () => {
    let save = bytes(1)
    const onSync = setup(() => Promise.resolve(save))

    await advance(FIVE_MINUTES + SETTLE)
    expect(onSync).toHaveBeenCalledTimes(1)

    await advance(FIVE_MINUTES + SETTLE)
    expect(onSync).toHaveBeenCalledTimes(1)

    save = bytes(2)
    await advance(FIVE_MINUTES + SETTLE)
    expect(onSync).toHaveBeenCalledTimes(2)
  })

  it('waits when the save is still being written', async () => {
    let value = 0
    const onSync = setup(() => Promise.resolve(bytes(++value)))

    await advance(FIVE_MINUTES + SETTLE)
    expect(onSync).not.toHaveBeenCalled()
  })

  it('waits while something else is using the save', async () => {
    const release = holdSave()
    const onSync = setup(() => Promise.resolve(bytes(1)))

    await advance(FIVE_MINUTES + SETTLE)
    expect(onSync).not.toHaveBeenCalled()

    release()
    await advance(FIVE_MINUTES + SETTLE)
    expect(onSync).toHaveBeenCalledTimes(1)
  })

  it('holds the save while it reads it again, so a transfer waits for the sync', async () => {
    let busyDuringSecondRead: boolean | null = null
    let reads = 0
    setup(() => {
      if (++reads === 2) busyDuringSecondRead = isSaveBusy()
      return Promise.resolve(bytes(1))
    })

    await advance(FIVE_MINUTES + SETTLE)
    expect(busyDuringSecondRead).toBe(true)
    expect(isSaveBusy()).toBe(false)
  })

  it('treats a blank save as no save, not a failure', async () => {
    const onSync = setup(() => Promise.resolve(new Uint8Array([0xFF, 0xFF, 0xFF]).buffer))

    await advance(FIVE_MINUTES + SETTLE)
    expect(onSync).not.toHaveBeenCalled()
    expect(screen.getByText('Este navegador ainda não tem um save do jogo.')).toBeTruthy()
  })

  it('does nothing while the game is closed', async () => {
    const getSave = vi.fn(() => Promise.resolve(bytes(1)))
    const onSync = setup(getSave, false)

    await advance(FIVE_MINUTES * 2)
    expect(getSave).not.toHaveBeenCalled()
    expect(onSync).not.toHaveBeenCalled()
    expect(screen.getByText('Só roda com o jogo aberto.')).toBeTruthy()
  })

  it('shows a failure and tries again on the next turn', async () => {
    const getSave = vi.fn().mockRejectedValueOnce(new Error('sem save')).mockResolvedValue(bytes(1))
    const onSync = setup(getSave)

    await advance(FIVE_MINUTES)
    expect(screen.getByText(/Falhou às .*sem save/)).toBeTruthy()

    await advance(FIVE_MINUTES + SETTLE)
    expect(onSync).toHaveBeenCalledTimes(1)
  })
})
