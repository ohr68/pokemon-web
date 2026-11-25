import { describe, expect, it } from 'vitest'
import type { SaveFileBackup } from '@/lib/gen3/save-sync.ts'
import { CONSOLE_BACKUP_LABEL, findUnsyncedConsoleBackup } from './console-backups.ts'

function backup (id: string, label: string | null): SaveFileBackup {
  return { id, label, sizeBytes: 441856, sha256: id, uploadedOnUtc: '2026-11-25T23:37:32Z' }
}

describe('findUnsyncedConsoleBackup', () => {
  it('finds a newest backup sent from the console', () => {
    const fromConsole = backup('b', CONSOLE_BACKUP_LABEL)

    expect(findUnsyncedConsoleBackup([fromConsole, backup('a', null)], null)).toBe(fromConsole)
    expect(findUnsyncedConsoleBackup([fromConsole], 'a')).toBe(fromConsole)
  })

  it('skips the one already synced', () => {
    expect(findUnsyncedConsoleBackup([backup('b', CONSOLE_BACKUP_LABEL)], 'b')).toBeNull()
  })

  it('waits when a save uploaded here is newer', () => {
    expect(findUnsyncedConsoleBackup([backup('c', null), backup('b', CONSOLE_BACKUP_LABEL)], null)).toBeNull()
  })

  it('finds nothing without backups', () => {
    expect(findUnsyncedConsoleBackup([], null)).toBeNull()
  })
})
