import type { Delivery } from './abilities'
import type { Resistances } from './damage'

/** What a fighter brings into a fight, derived from class and level for players and from the species for mobs. */
export interface CombatStats {
  readonly level: number
  readonly maxHealth: number
  /** Attack power per way of attacking. */
  readonly power: Readonly<Record<Delivery, number>>
  /** Chance of a critical hit, from 0 to 1. */
  readonly crit: number
  readonly armor: number
  readonly resist: Resistances
}
