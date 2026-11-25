import type { SaveFileBackup } from '@/lib/gen3/save-sync.ts'

/** The label the PokeHub Sync app on a 3DS gives the saves it sends. */
export const CONSOLE_BACKUP_LABEL = 'Do 3DS'

const storageKey = (gameSlug: string, userId: string) => `pokehub.syncedConsoleBackup.${gameSlug}.${userId}`

/**
 * The backup the 3DS app sent that this page still has to sync: the newest backup, when it came
 * from the console and isn't the one last synced. A save uploaded here afterwards is newer, and
 * already synced, so an older console backup then waits for the next one.
 */
export function findUnsyncedConsoleBackup (backups: SaveFileBackup[], lastSyncedId: string | null): SaveFileBackup | null {
  const newest = backups[0]

  return newest?.label === CONSOLE_BACKUP_LABEL && newest.id !== lastSyncedId ? newest : null
}

// Kept per browser: syncing the same save again elsewhere adds nothing, so this only spares a
// repeat.
export function readSyncedConsoleBackup (gameSlug: string, userId: string): string | null {
  try {
    return localStorage.getItem(storageKey(gameSlug, userId))
  } catch {
    return null
  }
}

export function markConsoleBackupSynced (gameSlug: string, userId: string, backupId: string) {
  try {
    localStorage.setItem(storageKey(gameSlug, userId), backupId)
  } catch {
    // Without storage, the page syncs the same backup again on its next visit: harmless.
  }
}
