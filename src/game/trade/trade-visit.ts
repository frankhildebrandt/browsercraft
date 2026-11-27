import { decodeAppearance } from '../../characters/appearance'
import type { NpcTrade } from '../../multiplayer/protocol'
import type { Vec3 } from '../../world/grid'
import { npcRoles, npcTitle } from '../npcs/npc-roles'
import type { NpcIcon } from '../npcs/npc-roles'
import type { NpcCard } from '../npcs/npc-wire'

/** Beyond this distance from the trader the client closes an open stall. */
export const STALL_REACH = 6

/** The stall a player has open: who runs it and its latest lists. */
export interface TradeVisit {
  readonly npc: number
  readonly name: string
  readonly title: string
  readonly icon: NpcIcon
  readonly offers: NpcTrade
}

/** A visit to the stall of `trader` showing `offers`. */
export function tradeVisit(trader: NpcCard, offers: NpcTrade): TradeVisit {
  const presentation = decodeAppearance(trader.avatar)?.features.presentation ?? 0
  return { npc: trader.id, name: trader.name, title: npcTitle(trader.role, presentation), icon: npcRoles[trader.role].icon, offers }
}

/** Whether a player at `player` is still close enough to the trader at `trader` to keep its stall open. */
export function atStall(player: Vec3, trader: Vec3 | undefined) {
  return trader !== undefined && Math.hypot(player[0] - trader[0], player[1] - trader[1], player[2] - trader[2]) <= STALL_REACH
}
