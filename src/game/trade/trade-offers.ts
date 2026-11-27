import type { Inventory } from '../inventory'
import { traderBuys } from './assortment'
import { buyPrice, sellPrice } from './pricing'
import type { TraderStall } from './trade-deal'
import type { TradeLedger } from './trade-ledger'

/** One line of a trader's list: the price of one `item` and how many the trader sells or buys today. */
export interface TradeOffer { readonly item: number; readonly price: number; readonly left: number }
/** A trader's lists for one player: the wares it sells and the player's goods it buys. */
export interface TradeOffers { readonly buy: TradeOffer[]; readonly sell: TradeOffer[] }

/** Distinct items of an inventory in slot order. */
function carried(inventory: Inventory) {
  return [...new Set(inventory.slots.flatMap(stack => stack ? [stack.id] : []))]
}

/** What `stall` offers the player `player` carrying `inventory` right now. */
export function tradeOffers(stall: TraderStall, inventory: Inventory, ledger: TradeLedger, player: string): TradeOffers {
  return {
    buy: stall.wares.map(item => ({ item, price: sellPrice(stall.role, item)!, left: ledger.stock(stall.npc, item) })),
    sell: carried(inventory).filter(item => traderBuys(stall.role, stall.wares, item))
      .map(item => ({ item, price: buyPrice(item), left: ledger.accepts(player, stall.npc, item) })),
  }
}
