import { stackLimit } from '../inventory'
import { itemValue } from './item-value'
import { traderTerms } from './trader-roles'
import type { TraderRole } from './trader-roles'

/**
 * Share of the base value a trader pays for an item. It stays below every markup, so no trader ever buys an item
 * back for as much as any trader sells it and buying to sell again always loses money.
 */
export const BUY_SHARE = .4
/** How many of one item a trader buys from one player per island day. */
export const DAILY_SALE_LIMIT = 20
const STOCK_SCALE = 48
const MAX_STOCK = 32
const MAX_TOOL_STOCK = 3

/** Taler `role` charges for one item `id`, at least 1, or undefined when the item is not traded. */
export function sellPrice(role: TraderRole, id: number): number | undefined {
  const value = itemValue(id)
  return value === undefined ? undefined : Math.max(1, Math.round(value * traderTerms[role].markup))
}

/** Taler any trader pays for one item `id`; 0 for items too cheap to buy, such as sand and stone. */
export function buyPrice(id: number): number {
  return Math.floor((itemValue(id) ?? 0) * BUY_SHARE)
}

/** How many of item `id` a trader has in stock after every dawn: many cheap goods, few precious ones. */
export function dailyStock(id: number): number {
  const stock = Math.round(STOCK_SCALE / Math.sqrt(itemValue(id) ?? 1))
  return Math.max(1, Math.min(stackLimit(id) === 1 ? MAX_TOOL_STOCK : MAX_STOCK, stock))
}
