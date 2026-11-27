import { itemInfo } from '../items/catalog'
import { HOTBAR_SIZE, stackLimit } from './inventory'
import type { Slots, Stack } from './inventory'

/** Sort rank of an item: tools first, then placeable blocks, then every other item. */
function category(id: number): number {
  const item = itemInfo(id)
  return item?.tool ? 0 : item?.block !== undefined ? 1 : 2
}

const byCategoryAndId = (a: number, b: number) => category(a) - category(b) || a - b

/** Sum the item counts of the given stacks per item id. */
function totals(stacks: Slots): Map<number, number> {
  const amounts = new Map<number, number>()
  for (const stack of stacks) if (stack) amounts.set(stack.id, (amounts.get(stack.id) ?? 0) + stack.count)
  return amounts
}

/** Split an item amount into full stacks followed by at most one partial stack. */
function stacksOf(id: number, amount: number): Stack[] {
  const limit = stackLimit(id)
  return Array.from({ length: Math.ceil(amount / limit) }, (_, index) => ({ id, count: Math.min(limit, amount - index * limit) }))
}

/**
 * Return a copy of the slots whose backpack part (behind the hotbar) is merged into full stacks, ordered by item
 * category and id and compacted to the front. The hotbar stays untouched and no item is lost or created.
 */
export function sortBackpack(slots: Slots): Slots {
  const hotbar = slots.slice(0, HOTBAR_SIZE).map(stack => stack && { ...stack })
  const amounts = totals(slots.slice(HOTBAR_SIZE))
  const sorted = [...amounts.keys()].sort(byCategoryAndId).flatMap(id => stacksOf(id, amounts.get(id)!))
  const empty = Array<null>(Math.max(0, slots.length - hotbar.length - sorted.length)).fill(null)
  return [...hotbar, ...sorted, ...empty]
}
