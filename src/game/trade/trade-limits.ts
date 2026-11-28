import type { Inventory } from '../inventory'
import { stackLimit } from '../inventory'
import type { TradeOffer } from './trade-offers'

/** Why a ware cannot be traded right now, as the trade panel shows it. */
export type TradeBlock = 'ausverkauft' | 'zu teuer' | 'kein Platz' | 'nichts zum Verkaufen' | 'genug für heute'
/** The most of an offer the player can trade at once, and why it is nothing. */
export interface TradeLimit { readonly max: number; readonly reason?: TradeBlock }
/** Amount buttons of a trade row. */
export type TradeAmount = '1' | '5' | 'max'

const limit = (max: number, reason?: TradeBlock): TradeLimit => max > 0 || !reason ? { max } : { max: 0, reason }

/** The largest count of at most `count` that fits into `inventory`. */
function fitting(inventory: Inventory, item: number, count: number) {
  let fits = count
  while (fits > 0 && !inventory.plan([], { id: item, count: fits })) fits--
  return fits
}

/** How many of a ware a player with `taler` and `inventory` can buy at once: stock, funds, one stack and free space. */
export function buyLimit({ item, price, left }: TradeOffer, taler: number, inventory: Inventory): TradeLimit {
  if (!left) return limit(0, 'ausverkauft')
  const affordable = Math.floor(taler / price)
  if (!affordable) return limit(0, 'zu teuer')
  return limit(fitting(inventory, item, Math.min(left, affordable, stackLimit(item))), 'kein Platz')
}

/** How many of a good a player with `inventory` can sell at once: what it owns, the trader's daily limit and one stack. */
export function sellLimit({ item, left }: TradeOffer, inventory: Inventory): TradeLimit {
  const owned = inventory.count(item)
  if (!owned) return limit(0, 'nichts zum Verkaufen')
  return limit(Math.min(owned, left, stackLimit(item)), 'genug für heute')
}

/** The count a trade row sends for the chosen amount button, never more than `max`. */
export function tradeCount(amount: TradeAmount, max: number) {
  return amount === 'max' ? max : Math.min(Number(amount), max)
}
