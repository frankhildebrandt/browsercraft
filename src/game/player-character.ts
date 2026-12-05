import { Inventory } from './inventory'
import type { Slots } from './inventory'
import { OffshoreHealth } from './offshore'
import type { OffshoreState } from './offshore'
import { Satiation } from './food/satiation'
import { newProgress } from './combat/progress'
import type { CombatProgress } from './combat/progress'

/**
 * Saved character state; `satiation` is missing in saves from before hunger existed, `combat` until the character
 * chose a class or gained experience.
 */
export interface PlayerProgress { inventory: Slots; offshore: OffshoreState; satiation?: number; combat?: CombatProgress }

/** Portable character state shared by island travel, saves and multiplayer checkpoints. */
export class PlayerCharacter {
  readonly inventory: Inventory
  readonly offshore: OffshoreHealth
  readonly satiation: Satiation
  /** Class, level and experience of the character. */
  combat: CombatProgress = newProgress()

  constructor(slots?: Slots, offshore?: OffshoreState, satiation?: number) {
    this.inventory = new Inventory(slots)
    this.offshore = new OffshoreHealth(offshore)
    this.satiation = new Satiation(satiation)
  }

  restore(progress: PlayerProgress) {
    this.inventory.restore(progress.inventory)
    this.offshore.restore(progress.offshore)
    this.satiation.restore(progress.satiation)
    this.combat = progress.combat ?? newProgress()
  }

  snapshot(): PlayerProgress {
    const { combat } = this
    const fought = combat.class !== undefined || combat.level > 1 || combat.xp > 0
    return { inventory: this.inventory.snapshot(), offshore: this.offshore.snapshot(), satiation: this.satiation.value,
      ...(fought && { combat }) }
  }
}
