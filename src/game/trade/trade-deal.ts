import type { Inventory } from '../inventory'
import { stackLimit } from '../inventory'
import { traderBuys } from './assortment'
import { buyPrice, sellPrice } from './pricing'
import type { TradeLedger } from './trade-ledger'
import type { TraderRole } from './trader-roles'

export type TradeSide = 'buy' | 'sell'
/** What a player asks a trader for: to `buy` from it or to `sell` to it `count` of `item`. */
export interface TradeOrder { readonly side: TradeSide; readonly item: number; readonly count: number }
/** A completed trade with the Taler that changed hands. */
export interface TradeDeal extends TradeOrder { readonly taler: number }
export type TradeResult = { readonly deal: TradeDeal } | { readonly refusal: string }

/** One trader as the market sees it. */
export interface TraderStall { readonly npc: number; readonly role: TraderRole; readonly wares: readonly number[] }

/** The Taler side of a player; changes are all-or-nothing, as with the account wallet. */
export interface TradePurse {
  readonly balance: number
  credit(amount: number): boolean
  debit(amount: number): boolean
}

/** A player at a stall: who it is, what it carries and its Taler. */
export interface TradeCustomer { readonly id: string; readonly inventory: Inventory; readonly purse: TradePurse }

const refuse = (refusal: string): TradeResult => ({ refusal })
const validCount = (item: number, count: number) => Number.isInteger(count) && count >= 1 && count <= stackLimit(item)

/** Sell `order.count` of a ware to the customer: stock, funds and inventory space are checked before anything moves. */
function sellToCustomer(stall: TraderStall, { item, count }: TradeOrder, { inventory, purse }: TradeCustomer, ledger: TradeLedger) {
  if (!stall.wares.includes(item)) return refuse('Diese Ware wird hier nicht angeboten.')
  if (!validCount(item, count)) return refuse('Ungültige Menge.')
  const stock = ledger.stock(stall.npc, item)
  if (!stock) return refuse('Diese Ware ist für heute ausverkauft.')
  if (count > stock) return refuse(`Davon sind nur noch ${stock} vorrätig.`)
  const taler = sellPrice(stall.role, item)! * count
  if (taler > purse.balance) return refuse('Dafür reichen deine Taler nicht.')
  const slots = inventory.plan([], { id: item, count })
  if (!slots) return refuse('Dafür ist kein Platz im Inventar.')
  if (!purse.debit(taler)) return refuse('Dafür reichen deine Taler nicht.')
  inventory.restore(slots)
  ledger.recordSale(stall.npc, item, count)
  return { deal: { side: 'buy', item, count, taler } } as const
}

/** Buy `order.count` of a good from the customer: the goods leave the inventory only if the payment fits the purse. */
function buyFromCustomer(stall: TraderStall, { item, count }: TradeOrder, customer: TradeCustomer, ledger: TradeLedger) {
  const { inventory, purse, id } = customer
  if (!traderBuys(stall.role, stall.wares, item)) return refuse('Das kauft dieser Händler nicht.')
  if (!validCount(item, count)) return refuse('Ungültige Menge.')
  if (count > ledger.accepts(id, stall.npc, item)) return refuse('So viel davon nimmt dieser Händler heute nicht mehr.')
  if (inventory.count(item) < count) return refuse('Davon hast du nicht genug.')
  const before = inventory.snapshot()
  const taler = buyPrice(item) * count
  if (!inventory.remove(item, count) || !purse.credit(taler)) {
    inventory.restore(before)
    return refuse('In deine Börse passen keine weiteren Taler.')
  }
  ledger.recordPurchase(id, stall.npc, item, count)
  return { deal: { side: 'sell', item, count, taler } } as const
}

/**
 * Carry out a trade between a customer and a stall, all or nothing: a refused trade leaves inventory, purse and
 * stock untouched and tells the player why.
 */
export function settleTrade(stall: TraderStall, order: TradeOrder, customer: TradeCustomer, ledger: TradeLedger): TradeResult {
  return order.side === 'buy' ? sellToCustomer(stall, order, customer, ledger) : buyFromCustomer(stall, order, customer, ledger)
}
