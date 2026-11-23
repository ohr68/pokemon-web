// A transfer is recorded on PokeHub before the game's save changes. If the page closes or the
// game fails to restart in between, PokeHub and the save disagree: a withdrawn Pokémon would
// be in the hub and still in the game, a delivered one marked as in the game but missing.
// The transfer is noted here first and cleared once the changed save is in the game; one
// left behind is settled against what the save really holds the next time it's read.

import { isAxiosError } from 'axios'
import { fireRedApi } from '@/lib/firered-auth.ts'
import { catchKeyFor } from './firered-sync.ts'
import { readGen3Save, type Gen3Save } from './save-reader.ts'

export type PendingTransfer =
  | { kind: 'deliver', deliveries: Array<{ pokemonId: string, catchKey: string }> }
  | { kind: 'withdraw', catchKeys: string[] }

export interface SettledTransfer {
  kind: PendingTransfer['kind']
  // Pokémon put back where the save says they are: in the game, or waiting for delivery.
  fixed: number
}

export class TransferSettleError extends Error {}

// Per player in the save, so two games in this browser keep their own.
const storageKey = (save: Gen3Save) => `firered.pendingTransfer.${save.trainerId}`

export function beginTransfer (save: Gen3Save, transfer: PendingTransfer) {
  try {
    localStorage.setItem(storageKey(save), JSON.stringify(transfer))
  } catch {
    // Without storage the transfer still runs; only the recovery after a crash is lost.
  }
}

export function finishTransfer (save: Gen3Save) {
  try {
    localStorage.removeItem(storageKey(save))
  } catch {
    // Nothing stored.
  }
}

function readPending (save: Gen3Save): PendingTransfer | null {
  try {
    const text = localStorage.getItem(storageKey(save))
    return text ? (JSON.parse(text) as PendingTransfer) : null
  } catch {
    return null
  }
}

/**
 * Settles a transfer the page couldn't finish against the save the game has now. Returns null
 * when nothing was pending. A failure PokeHub refused clears the note (retrying can't help);
 * a network failure keeps it for next time.
 */
export async function settlePendingTransfer (saveFile: ArrayBuffer): Promise<SettledTransfer | null> {
  const save = readGen3Save(saveFile)
  const pending = readPending(save)
  if (!pending) return null

  const present = save.pokemon.map(catchKeyFor)
  const inSave = new Set(present)

  try {
    if (pending.kind === 'withdraw') {
      // Still in the save: the withdrawal didn't happen in the game, so they go back inside it.
      const stillThere = pending.catchKeys.filter((key) => inSave.has(key))
      if (stillThere.length > 0) {
        await fireRedApi.post('game/save/withdrawals/cancel', { catchKeys: stillThere, presentCatchKeys: present })
      }

      finishTransfer(save)
      return { kind: 'withdraw', fixed: stillThere.length }
    }

    // Missing from the save: the delivery didn't reach the game, so they wait for it again.
    // Ones PokeHub still lists as waiting were never recorded as delivered.
    const missing = pending.deliveries.filter((d) => !inSave.has(d.catchKey)).map((d) => d.pokemonId)
    let fixed = 0

    if (missing.length > 0) {
      const { data: waiting } = await fireRedApi.get<Array<{ id: string }>>('game/save/deliveries')
      const stillWaiting = new Set(waiting.map((p) => p.id))
      const delivered = missing.filter((id) => !stillWaiting.has(id))

      if (delivered.length > 0) {
        await fireRedApi.post('game/save/redeliveries', { pokemonIds: delivered, presentCatchKeys: present })
        fixed = delivered.length
      }
    }

    finishTransfer(save)
    return { kind: 'deliver', fixed }
  } catch (error) {
    if (isAxiosError(error) && error.response && error.response.status < 500) {
      finishTransfer(save)
      throw new TransferSettleError(pending.kind === 'withdraw'
        ? 'Uma transferência para o hub foi interrompida e não deu para desfazê-la. Confira em Meus Pokémons se algum Pokémon ficou nos dois lugares.'
        : 'Uma entrega foi interrompida e não deu para colocá-la na fila de novo. Confira em Meus Pokémons.')
    }

    throw error
  }
}
