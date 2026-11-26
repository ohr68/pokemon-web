import type { BattleData } from '@/@types/pokehub.ts'
import type { Gen3Data } from '@/lib/gen3/save-sync.ts'

/** The held item's name, or its number when it isn't known (yet). */
export function heldItemLabel (data: Pick<BattleData, 'heldItemId' | 'heldItemNumbering'>, items: Gen3Data['items'] | undefined) {
  if (!data.heldItemId) return 'Nenhum'

  const item = data.heldItemNumbering && items?.find((i) =>
    (data.heldItemNumbering === 'gen3' ? i.gen3Index : i.modernIndex) === data.heldItemId)

  return item ? displayName(item.name) : `#${data.heldItemId}`
}

// PokéAPI's "tail-whip" reads as "Tail Whip", as in the games.
export function displayName (name: string) {
  return name.split('-').filter(Boolean).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
}
