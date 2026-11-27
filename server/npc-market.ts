import type { NpcProfile } from '../src/game/npcs/npc-census'
import { traderWares } from '../src/game/trade/assortment'
import { settleTrade } from '../src/game/trade/trade-deal'
import type { TradeCustomer, TradeDeal, TradeOrder, TraderStall } from '../src/game/trade/trade-deal'
import { TradeLedger } from '../src/game/trade/trade-ledger'
import { tradeOffers } from '../src/game/trade/trade-offers'
import { isTrader } from '../src/game/trade/trader-roles'
import type { NpcTrade, ServerMessage } from '../src/multiplayer/protocol'
import type { IslandBiome } from '../src/world/biomes'
import { seedHash } from '../src/world/noise'

/** A player who can trade: collect mode, not building freely. `settled` runs after every completed trade. */
export interface NpcCustomer extends TradeCustomer {
  settled(deal: TradeDeal): void
}

/**
 * The stalls of an island's traders: wares decided by island seed, biome and NPC, and one ledger of the day's sales
 * and purchases that restocks every stall at dawn. Stock lives only as long as the room; a reloaded island restocks.
 */
export class NpcMarket {
  private readonly ledger = new TradeLedger()
  private readonly stalls = new Map<number, TraderStall>()

  constructor(private readonly seed: string, private readonly biome: IslandBiome) {}

  /** Follow the island clock so the stalls restock at dawn. */
  observe(time: number) { this.ledger.observe(time) }

  /** The stall of the NPC with `profile`, or undefined for NPCs who do not trade. */
  stall({ id, role }: NpcProfile): TraderStall | undefined {
    if (!isTrader(role)) return
    let stall = this.stalls.get(id)
    if (!stall) this.stalls.set(id, stall = { npc: id, role, wares: traderWares(role, seedHash(`${this.seed}:trader:${id}`), this.biome) })
    return stall
  }

  /** The stall's lists for `customer`; `open` asks the client to show the trade panel. */
  offers(stall: TraderStall, customer: TradeCustomer, extra: Pick<NpcTrade, 'open' | 'deal'> = {}): NpcTrade {
    return { type: 'npc-trade', npc: stall.npc, taler: customer.purse.balance, ...tradeOffers(stall, customer.inventory, this.ledger, customer.id), ...extra }
  }

  /** Carry out `order` at `stall` and answer with the updated lists, or with the reason it was refused. */
  trade(stall: TraderStall, order: TradeOrder, customer: NpcCustomer): ServerMessage {
    const result = settleTrade(stall, order, customer, this.ledger)
    if ('refusal' in result) return { type: 'notice', message: result.refusal }
    customer.settled(result.deal)
    return this.offers(stall, customer, { deal: result.deal })
  }
}
