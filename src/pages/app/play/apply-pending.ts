import { fetchAwaitingItems, markItemsDelivered, type AwaitingItem } from '@/api/pokehub/economy.ts'
import { addItemsToBag, type BagResult } from '@/lib/gen3/bag.ts'
import { deliverToGame, getAwaitingDelivery, type DeliveryResult } from '@/lib/gen3/box-transfer.ts'
import { readGameSave, saveFamilyOf, takesShopItems, transfersPokemonOf } from '@/lib/gen3/save-games.ts'
import { readGen3Save } from '@/lib/gen3/save-reader.ts'
import { backUpSave } from '@/lib/gen3/save-sync.ts'
import { finishTransfer } from '@/lib/gen3/transfer-journal.ts'
import type { GameConnection } from '@/lib/game-connection.ts'
import type { GbaEmulatorHandle } from './gba-emulator.tsx'
import { settleTransfer } from './settle-transfer.ts'

export interface AppliedPending {
  delivery: DeliveryResult | null
  items: BagResult<AwaitingItem> | null
  restarted: boolean
  backedUp: boolean
}

const NOTHING: AppliedPending = { delivery: null, items: null, restarted: false, backedUp: true }

/**
 * Puts every Pokémon and item waiting for the game into its save, with a single restart and a
 * backup before and after. Call it holding the save. Past `deadline` (a time in ms) it changes
 * nothing, so a slow answer can't restart a game the player has started playing.
 */
export async function applyPending (game: GameConnection, emulator: GbaEmulatorHandle, deadline?: number): Promise<AppliedPending> {
  // A game PokeHub only reads keeps them waiting. One that takes Pokémon but not items yet gets
  // only the Pokémon, and its purchases keep waiting.
  if (!transfersPokemonOf(game.slug)) return NOTHING

  const before = await emulator.getSave()
  readGameSave(game.slug, before)
  await settleTransfer(game, before)

  const [waiting, items] = await Promise.all([
    getAwaitingDelivery(game),
    takesShopItems(game.slug) ? fetchAwaitingItems(game.id) : Promise.resolve([])
  ])
  if (waiting.length === 0 && items.length === 0) return NOTHING
  if (deadline !== undefined && Date.now() > deadline) return NOTHING

  await backUpSave(game, before)

  try {
    const delivery = waiting.length > 0 ? await deliverToGame(game, before) : null
    const withPokemon = delivery?.save ?? before
    const bag = items.length > 0 ? addItemsToBag(withPokemon, items, saveFamilyOf(game.slug)) : null
    const changed = bag?.save ?? withPokemon
    const restarted = (delivery?.delivered.length ?? 0) > 0 || (bag?.added.length ?? 0) > 0

    if (!restarted) return { delivery, items: bag, restarted: false, backedUp: true }

    await emulator.restoreSave(changed)
    finishTransfer(game, readGen3Save(changed, saveFamilyOf(game.slug)))

    // Right after the game has them, so a closed page can't hand the same items out twice.
    if (bag && bag.added.length > 0) await markItemsDelivered(bag.added.map((item) => item.id))

    // That copy failing doesn't undo anything: the next sync stores it.
    const backedUp = await backUpSave(game, changed, 'Depois de uma entrega').then(() => true, () => false)

    return { delivery, items: bag, restarted: true, backedUp }
  } catch (error) {
    // A transfer recorded on PokeHub whose save didn't reach the game is settled right away
    // against the save the game still has. If that fails too, it's retried on the next read.
    try {
      await settleTransfer(game, await emulator.getSave())
    } catch {
      // Kept for next time.
    }

    throw error
  }
}
