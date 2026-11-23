import { leafLitter } from '../world/tree-seeds'
import type { LeafBundle } from '../world/tree-seeds'
import type { Inventory } from './inventory'
import { bodyClear } from './player'
import type { Session } from './session'

const PICKUP_RADIUS = .66

export function planLeafPickup(inventory: Inventory, { seed, count, seeds }: LeafBundle) {
  const leaves = { id: seed.leaves, count }
  return seeds ? inventory.plan([], leaves, { id: seed.id, count: seeds }) : inventory.plan([], leaves)
}

/** Collect nearby sprites at the player's feet on the authoritative simulation. */
export class LeafPickups {
  private cooldown = 0

  constructor(private readonly session: Session) {}

  advance(dt: number): { bundle: LeafBundle; fireChanged: boolean } | 'full' | undefined {
    const { world, player, inventory, fire, creative } = this.session
    this.cooldown -= dt
    if (creative || this.cooldown > 0) return
    this.cooldown = .10
    const [x, y, z] = player.pose.position
    let full = false
    for (let cy = Math.floor(y - .35); cy <= Math.floor(y + .40); cy++) {
      for (let cz = Math.floor(z - PICKUP_RADIUS); cz <= Math.floor(z + PICKUP_RADIUS); cz++) {
        for (let cx = Math.floor(x - PICKUP_RADIUS); cx <= Math.floor(x + PICKUP_RADIUS); cx++) {
          if (Math.hypot(cx + .5 - x, cz + .5 - z) > PICKUP_RADIUS || Math.abs(cy + .12 - y) > .42) continue
          const bundle = leafLitter.get(world.read(cx, cy, cz))
          if (!bundle) continue
          if (!bodyClear(player.pose.position, world.read)) return
          const next = planLeafPickup(inventory, bundle)
          if (!next) { full = true; continue }
          if (!world.collectLeafLitter(cx, cy, cz)) continue
          inventory.slots = next
          return { bundle, fireChanged: fire.extinguish([cx, cy, cz]) }
        }
      }
    }
    if (full) {
      this.cooldown = 1
      return 'full'
    }
  }
}
