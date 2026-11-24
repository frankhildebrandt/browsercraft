import { isSolid } from '../blocks/catalog'
import { Block } from '../world/block-ids'
import { sameCell } from '../world/grid'
import type { BlockReader, Vec3 } from '../world/grid'
import { raycast } from '../world/raycast'
import { leafLitter } from '../world/tree-seeds'
import type { LeafBundle } from '../world/tree-seeds'
import type { Inventory } from './inventory'
import { bodyClear } from './player'
import type { Session } from './session'

const PICKUP_RADIUS = 3

function canReachDrop([x, y, z]: Vec3, cell: Vec3, read: BlockReader) {
  const [cx, cy, cz] = cell
  const origin: Vec3 = [x, y + .55, z]
  const direction: Vec3 = [cx + .5 - x, cy + .12 - origin[1], cz + .5 - z]
  const hit = raycast(origin, direction, (bx, by, bz) => {
    const block = read(bx, by, bz)
    return (bx === cx && by === cy && bz === cz) || isSolid(block) ? block : Block.Air
  }, Math.hypot(...direction))
  return hit !== null && sameCell(hit.cell, cell)
}

export function planLeafPickup(inventory: Inventory, { seed, count, seeds }: LeafBundle) {
  const leaves = { id: seed.leaves, count }
  return seeds ? inventory.plan([], leaves, { id: seed.id, count: seeds }) : inventory.plan([], leaves)
}

/** Collect reachable sprites around the player's feet on the authoritative simulation. */
export class LeafPickups {
  private cooldown = 0

  constructor(private readonly session: Session) {}

  advance(dt: number): { bundle: LeafBundle; fireChanged: boolean } | 'full' | undefined {
    const { world, player, inventory, fire, creative } = this.session
    this.cooldown -= dt
    if (creative || this.cooldown > 0) return
    this.cooldown = .10
    const position = player.pose.position
    const [x, y, z] = position
    let full = false
    for (let cy = Math.floor(y - .35); cy <= Math.floor(y + .40); cy++) {
      for (let cz = Math.floor(z - PICKUP_RADIUS); cz <= Math.floor(z + PICKUP_RADIUS); cz++) {
        for (let cx = Math.floor(x - PICKUP_RADIUS); cx <= Math.floor(x + PICKUP_RADIUS); cx++) {
          if ((cx + .5 - x) ** 2 + (cz + .5 - z) ** 2 > PICKUP_RADIUS ** 2 || Math.abs(cy + .12 - y) > .42) continue
          const bundle = leafLitter.get(world.read(cx, cy, cz))
          if (!bundle) continue
          const cell: Vec3 = [cx, cy, cz]
          if (!canReachDrop(position, cell, world.read)) continue
          if (!bodyClear(position, world.read)) return
          const next = planLeafPickup(inventory, bundle)
          if (!next) { full = true; continue }
          if (!world.collectLeafLitter(cx, cy, cz)) continue
          inventory.slots = next
          return { bundle, fireChanged: fire.extinguish(cell) }
        }
      }
    }
    if (full) {
      this.cooldown = 1
      return 'full'
    }
  }
}
