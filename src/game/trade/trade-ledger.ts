import { DAILY_SALE_LIMIT, dailyStock } from './pricing'

/**
 * What the traders of one island have sold and bought since the last dawn. Every trader restocks each ware to its
 * daily stock and accepts {@link DAILY_SALE_LIMIT} of each good from every player again once the clock passes dawn.
 */
export class TradeLedger {
  private readonly sold = new Map<string, number>()
  private readonly bought = new Map<string, number>()
  private time?: number

  /** Follow the island clock; a time earlier than the last one means a new day has dawned. */
  observe(time: number) {
    if (this.time !== undefined && time < this.time) this.restock()
    this.time = time
  }

  /** How many of `item` the trader `npc` still has for sale today. */
  stock(npc: number, item: number) {
    return Math.max(0, dailyStock(item) - (this.sold.get(`${npc}:${item}`) ?? 0))
  }

  /** How many more of `item` the trader `npc` buys from `player` today. */
  accepts(player: string, npc: number, item: number) {
    return Math.max(0, DAILY_SALE_LIMIT - (this.bought.get(`${player}:${npc}:${item}`) ?? 0))
  }

  /** Note that the trader `npc` sold `count` of `item`. */
  recordSale(npc: number, item: number, count: number) {
    add(this.sold, `${npc}:${item}`, count)
  }

  /** Note that the trader `npc` bought `count` of `item` from `player`. */
  recordPurchase(player: string, npc: number, item: number, count: number) {
    add(this.bought, `${player}:${npc}:${item}`, count)
  }

  private restock() {
    this.sold.clear()
    this.bought.clear()
  }
}

function add(counts: Map<string, number>, key: string, count: number) {
  counts.set(key, (counts.get(key) ?? 0) + count)
}
