// A transfer is recorded on PokeHub before the game's save changes. If the page closes or the
// game fails to restart in between, PokeHub and the save disagree: a withdrawn Pokémon would
// be in the hub and still in the game, a delivered one marked as in the game but missing.
// The transfer is noted here first and cleared once the changed save is in the game; one
// left behind is settled against what the save really holds the next time it's read.

import { isAxiosError } from 'axios'
import type { GameConnection } from '@/lib/game-connection.ts'
import { catchKeyFor } from './save-sync.ts'
import { saveFamilyOf } from './save-games.ts'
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

// Per game and per player in the save, so each game in this browser keeps its own.
const storageKey = (game: GameConnection, save: Gen3Save) => game.storageKey(`pendingTransfer.${save.trainerId}`)

export function beginTransfer (game: GameConnection, save: Gen3Save, transfer: PendingTransfer) {
  try {
    localStorage.setItem(storageKey(game, save), JSON.stringify(transfer))
  } catch {
    // Without storage the transfer still runs; only the recovery after a crash is lost.
  }
}

export function finishTransfer (game: GameConnection, save: Gen3Save) {
  try {
    localStorage.removeItem(storageKey(game, save))
  } catch {
    // Nothing stored.
  }
}

function readPending (game: GameConnection, save: Gen3Save): PendingTransfer | null {
  try {
    const text = localStorage.getItem(storageKey(game, save))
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
export async function settlePendingTransfer (game: GameConnection, saveFile: ArrayBuffer): Promise<SettledTransfer | null> {
  const save = readGen3Save(saveFile, saveFamilyOf(game.slug))
  const pending = readPending(game, save)
  if (!pending) return null

  const present = save.pokemon.map(catchKeyFor)
  const inSave = new Set(present)

  try {
    if (pending.kind === 'withdraw') {
      // Still in the save: the withdrawal didn't happen in the game, so they go back inside it.
      const stillThere = pending.catchKeys.filter((key) => inSave.has(key))
      if (stillThere.length > 0) {
        await game.api.post('game/save/withdrawals/cancel', { catchKeys: stillThere, presentCatchKeys: present })
      }

      finishTransfer(game, save)
      return { kind: 'withdraw', fixed: stillThere.length }
    }

    // Missing from the save: the delivery didn't reach the game, so they wait for it again.
    // Ones PokeHub still lists as waiting were never recorded as delivered.
    const missing = pending.deliveries.filter((d) => !inSave.has(d.catchKey)).map((d) => d.pokemonId)
    let fixed = 0

    if (missing.length > 0) {
      const { data: waiting } = await game.api.get<Array<{ id: string }>>('game/save/deliveries')
      const stillWaiting = new Set(waiting.map((p) => p.id))
      const delivered = missing.filter((id) => !stillWaiting.has(id))

      if (delivered.length > 0) {
        await game.api.post('game/save/redeliveries', { pokemonIds: delivered, presentCatchKeys: present })
        fixed = delivered.length
      }
    }

    finishTransfer(game, save)
    return { kind: 'deliver', fixed }
  } catch (error) {
    if (isAxiosError(error) && error.response && error.response.status < 500) {
      finishTransfer(game, save)
      throw new TransferSettleError(pending.kind === 'withdraw'
        ? 'Uma transferência para o hub foi interrompida e não deu para desfazê-la. Confira em Meus Pokémons se algum Pokémon ficou nos dois lugares.'
        : 'Uma entrega foi interrompida e não deu para colocá-la na fila de novo. Confira em Meus Pokémons.')
    }

    throw error
  }
}
