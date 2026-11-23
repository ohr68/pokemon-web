import { describe, expect, it } from 'vitest'
import { describeSync, type SyncStatusProps } from './sync-status.tsx'

const base: SyncStatusProps = { progress: null, outcome: null, isRunning: true, lastBackupUtc: null }
const at = new Date(2026, 10, 23, 9, 10)

describe('describeSync', () => {
  it('shows progress over the last outcome', () => {
    const state = describeSync({ ...base, progress: { done: 1, total: 3 }, outcome: { kind: 'failed', at, message: 'x' } })
    expect(state.title).toBe('Sincronizando')
    expect(state.detail).toBe('1 de 3 Pokémon')
  })

  it('says a sync covers the last in-game save, not the progress since', () => {
    const state = describeSync({ ...base, outcome: { kind: 'synced', at } })
    expect(state.tone).toBe('good')
    expect(state.detail).toContain('Último save do jogo')
  })

  it('shows why a sync failed', () => {
    const state = describeSync({ ...base, outcome: { kind: 'failed', at, message: 'sem rede' } })
    expect(state.tone).toBe('bad')
    expect(state.detail).toContain('sem rede')
  })

  it('asks for a first save', () => {
    expect(describeSync({ ...base, outcome: { kind: 'no-save', at } }).title).toBe('Nenhum save ainda')
  })

  it('says when another tab has the game', () => {
    expect(describeSync({ ...base, isRunning: false, isElsewhere: true }).title).toBe('Aberto em outra aba')
  })

  it('falls back on the last backup before the first sync', () => {
    const state = describeSync({ ...base, isRunning: false, lastBackupUtc: at.toISOString() })
    expect(state.title).toBe('Jogo fechado')
    expect(state.detail).toContain('Último backup')
  })
})
