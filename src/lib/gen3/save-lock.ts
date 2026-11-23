// Sync, transfers, restores and imports all read or replace the game's save. Automatic sync
// checks this and waits for its next turn instead of running in the middle of one; the
// player's own actions wait for whatever is running to end.
let holds = 0

const WAIT_STEP_MS = 100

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

/** Waits until nothing else is using the save, then holds it. */
export async function waitForSave (): Promise<() => void> {
  while (isSaveBusy()) {
    await new Promise((resolve) => setTimeout(resolve, WAIT_STEP_MS))
  }

  return holdSave()
}
