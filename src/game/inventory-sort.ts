import { sortStacks } from 'slop3.js/simulation/stack-order'
import { itemInfo } from '../items/catalog'
import { HOTBAR_SIZE, stackLimit } from './inventory'
import type { Slots } from './inventory'

/** Sort rank of an item: tools first, then placeable blocks, then every other item. */
function category(id: number): number {
  const item = itemInfo(id)
  return item?.tool ? 0 : item?.block !== undefined ? 1 : 2
}

const byCategoryAndId = (a: number, b: number) => category(a) - category(b) || a - b

export function sortBackpack(slots: Slots): Slots {
  return sortStacks(slots, HOTBAR_SIZE, stackLimit, byCategoryAndId)
}
