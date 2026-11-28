import type { TradeCategory } from './item-category'

/** NPC roles that run a stall: the general store at every dock and the market traders of towns and bazaars. */
export const TRADER_ROLES = ['merchant', 'grocer', 'builder', 'curio'] as const
export type TraderRole = typeof TRADER_ROLES[number]

interface TraderTerms {
  /** Factor on the base value of an item that the trader charges. */
  readonly markup: number
  /** Categories of goods the trader buys from players besides its own wares. */
  readonly buys: readonly TradeCategory[]
}

export const traderTerms: Readonly<Record<TraderRole, TraderTerms>> = {
  merchant: { markup: 1.5, buys: ['wood', 'ore', 'metal', 'tool', 'light', 'resource'] },
  grocer: { markup: 1.4, buys: ['food', 'seed', 'plant'] },
  builder: { markup: 1.4, buys: ['rock', 'wood', 'building'] },
  curio: { markup: 1.8, buys: ['gem', 'curio', 'decor'] },
}

export const isTrader = (role: string): role is TraderRole => (TRADER_ROLES as readonly string[]).includes(role)
