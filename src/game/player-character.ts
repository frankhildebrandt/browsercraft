import { Inventory } from './inventory'
import type { Slots } from './inventory'
import { OffshoreHealth } from './offshore'
import type { OffshoreState } from './offshore'
import { Satiation } from './food/satiation'

/** Saved character state; `satiation` is missing in saves from before hunger existed. */
export interface PlayerProgress { inventory: Slots; offshore: OffshoreState; satiation?: number }

/** Portable character state shared by island travel, saves and multiplayer checkpoints. */
export class PlayerCharacter {
  readonly inventory: Inventory
  readonly offshore: OffshoreHealth
  readonly satiation: Satiation

  constructor(slots?: Slots, offshore?: OffshoreState, satiation?: number) {
    this.inventory = new Inventory(slots)
    this.offshore = new OffshoreHealth(offshore)
    this.satiation = new Satiation(satiation)
  }

  restore(progress: PlayerProgress) {
    this.inventory.restore(progress.inventory)
    this.offshore.restore(progress.offshore)
    this.satiation.restore(progress.satiation)
  }

  snapshot(): PlayerProgress {
    return { inventory: this.inventory.snapshot(), offshore: this.offshore.snapshot(), satiation: this.satiation.value }
  }
}
