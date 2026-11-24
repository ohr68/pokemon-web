// Adds items to the bag of a FireRed/LeafGreen save. The bag sits in section 1 of the latest
// copy of the save. Each slot is an item id and a quantity, and the quantity is stored XORed
// with the save's security key, so an empty slot holds the key itself.

import { findLatestSlot, FOOTER_CHECKSUM, Gen3SaveError, SECTION_DATA_SIZE } from './save-reader.ts'
import { sectionChecksum } from './save-writer.ts'

const GAME_CODE_OFFSET = 0xAC
const FRLG_GAME_CODE = 1
const SECURITY_KEY_OFFSET = 0xF20
const BAG_SECTION = 1
const SLOT_SIZE = 4

// More than this in one stack isn't something every Gen 3 game can show.
export const MAX_STACK = 99

export type BagPocket = 'items' | 'balls'

const POCKETS: Record<BagPocket, { offset: number, slots: number }> = {
  items: { offset: 0x310, slots: 42 },
  balls: { offset: 0x430, slots: 13 }
}

export interface BagItem {
  id: string
  itemId: number
  itemName: string
  pocket: string
  quantity: number
}

export interface BagResult<T extends BagItem> {
  save: ArrayBuffer
  added: T[]
  notAdded: Array<{ item: T, reason: string }>
}

/** Items already in a pocket, as the game would show them. */
export function readPocket (file: ArrayBuffer, pocket: BagPocket): Array<{ itemId: number, quantity: number }> {
  const { view, section, key } = openBag(file)
  const { offset, slots } = POCKETS[pocket]
  const items: Array<{ itemId: number, quantity: number }> = []

  for (let i = 0; i < slots; i++) {
    const at = section + offset + i * SLOT_SIZE
    const itemId = view.getUint16(at, true)
    if (itemId !== 0) items.push({ itemId, quantity: view.getUint16(at + 2, true) ^ key })
  }

  return items
}

/**
 * Adds to the item's stack, or to the first empty slot of its pocket. An item that doesn't fit
 * is reported and the rest still go in. The original save is left unchanged.
 */
export function addItemsToBag<T extends BagItem> (saveFile: ArrayBuffer, items: T[]): BagResult<T> {
  const file = saveFile.slice(0)
  const { view, section, key } = openBag(file)
  const added: T[] = []
  const notAdded: BagResult<T>['notAdded'] = []

  for (const item of items) {
    const pocket = POCKETS[item.pocket as BagPocket]

    if (!pocket) {
      notAdded.push({ item, reason: 'esse tipo de item não pode entrar na mochila' })
      continue
    }

    let stack = -1
    let empty = -1

    for (let i = 0; i < pocket.slots; i++) {
      const id = view.getUint16(section + pocket.offset + i * SLOT_SIZE, true)
      if (id === item.itemId && stack < 0) stack = i
      if (id === 0 && empty < 0) empty = i
    }

    const index = stack >= 0 ? stack : empty

    if (index < 0) {
      notAdded.push({ item, reason: 'não há espaço nesse bolso da mochila' })
      continue
    }

    const at = section + pocket.offset + index * SLOT_SIZE
    const current = stack >= 0 ? view.getUint16(at + 2, true) ^ key : 0

    if (current + item.quantity > MAX_STACK) {
      notAdded.push({ item, reason: `passaria de ${MAX_STACK} na mochila` })
      continue
    }

    view.setUint16(at, item.itemId, true)
    view.setUint16(at + 2, (current + item.quantity) ^ key, true)
    added.push(item)
  }

  view.setUint16(section + FOOTER_CHECKSUM, sectionChecksum(view, section, SECTION_DATA_SIZE), true)

  return { save: file, added, notAdded }
}

function openBag (file: ArrayBuffer) {
  const slot = findLatestSlot(file)
  if (!slot) throw new Gen3SaveError('No valid save found. Save the game in the game first.')

  const view = new DataView(file)
  const trainer = slot.sections.get(0)
  const section = slot.sections.get(BAG_SECTION)

  if (trainer === undefined || section === undefined) throw new Gen3SaveError('This save is incomplete.')
  if (view.getUint32(trainer + GAME_CODE_OFFSET, true) !== FRLG_GAME_CODE) {
    throw new Gen3SaveError('Items can only be delivered to FireRed or LeafGreen.')
  }

  return { view, section, key: view.getUint32(trainer + SECURITY_KEY_OFFSET, true) & 0xFFFF }
}
