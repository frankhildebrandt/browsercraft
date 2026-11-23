import { Inventory } from './inventory'
import type { Slots } from './inventory'
import { OffshoreHealth } from './offshore'
import type { OffshoreState } from './offshore'

export interface PlayerProgress { inventory: Slots; offshore: OffshoreState }

/** Portable character state shared by island travel, saves and multiplayer checkpoints. */
export class PlayerCharacter {
  readonly inventory: Inventory
  readonly offshore: OffshoreHealth

  constructor(slots?: Slots, offshore?: OffshoreState) {
    this.inventory = new Inventory(slots)
    this.offshore = new OffshoreHealth(offshore)
  }

  restore(progress: PlayerProgress) {
    this.inventory.restore(progress.inventory)
    this.offshore.restore(progress.offshore)
  }

  snapshot(): PlayerProgress {
    return { inventory: this.inventory.snapshot(), offshore: this.offshore.snapshot() }
  }
}
