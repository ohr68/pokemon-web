// Sync, transfers, restores and imports all read or replace the game's save. Automatic sync
// checks this and waits for its next turn instead of running in the middle of one.
let holds = 0

/** Marks the save as in use; call the returned function when done. */
export function holdSave (): () => void {
  holds++
  let released = false

  return () => {
    if (released) return
    released = true
    holds--
  }
}

export function isSaveBusy () {
  return holds > 0
}
