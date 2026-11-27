import { blocks } from '../../blocks/catalog'
import { blockShapes } from '../../world/collision-shape'
import { UNKNOWN } from '../../world/grid'
import type { BlockReader, Vec3 } from '../../world/grid'
import { isLava } from '../../world/lava-level'
import { isWater } from '../../world/water-level'
import { bodyClear } from '../player'

/** Largest height difference an NPC climbs or descends between neighbouring cells. */
export const NPC_STEP = 1
const TOLERANCE = .01

/** Top height of the block in cell (`x`, `y`, `z`), or undefined when it cannot carry a walker. */
function supportTop(read: BlockReader, x: number, y: number, z: number): number | undefined {
  const id = read(x, y, z)
  if (id === UNKNOWN || !blocks[id]?.solid || isLava(id)) return
  const shapes = blockShapes(id, [x, y, z], read)
  return y + (shapes ? Math.max(...shapes.map(([, max]) => max[1])) : 1)
}

const liquid = (id: number) => isWater(id) || isLava(id)

/** Whether a body with its feet at height `feet` in column (`x`, `z`) would stand in water or lava. */
function soaked(read: BlockReader, x: number, feet: number, z: number) {
  const y = Math.floor(feet)
  return liquid(read(x, y, z)) || liquid(read(x, y + 1, z))
}

/**
 * Feet height of a walker standing in column (`x`, `z`) within `reach` blocks of `nearY`, preferring the highest
 * floor. Undefined where every floor in reach is flooded, lacks headroom or is not loaded.
 */
export function standHeight(read: BlockReader, x: number, z: number, nearY: number, reach = NPC_STEP): number | undefined {
  for (let y = Math.floor(nearY + reach); y >= Math.floor(nearY - reach) - 1; y--) {
    const top = supportTop(read, x, y, z)
    if (top === undefined || Math.abs(top - nearY) > reach + TOLERANCE) continue
    if (!soaked(read, x, top, z) && bodyClear([x + .5, top, z + .5], read)) return top
  }
}

/** Whether a walker can keep standing at `position`: its floor, headroom and dry feet are all still there. */
export function safeStand(read: BlockReader, [x, y, z]: Vec3) {
  const ground = standHeight(read, Math.floor(x), Math.floor(z), y, .45)
  return ground !== undefined && Math.abs(ground - y) < .45
}

/**
 * Nearest stand to `anchor` within `radius` columns, searched in growing rings: first at the anchor's own level, then
 * up to `rise` blocks above or below it, so an NPC rather waits beside a fountain than on top of it.
 */
export function findStand(read: BlockReader, anchor: Vec3, radius = 4, rise = 4): Vec3 | undefined {
  return ringStand(read, anchor, radius, NPC_STEP) ?? ringStand(read, anchor, radius, rise)
}

function ringStand(read: BlockReader, [ax, ay, az]: Vec3, radius: number, reach: number): Vec3 | undefined {
  const cx = Math.floor(ax), cz = Math.floor(az)
  for (let ring = 0; ring <= radius; ring++) {
    for (let dz = -ring; dz <= ring; dz++) {
      for (let dx = -ring; dx <= ring; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue
        const feet = standHeight(read, cx + dx, cz + dz, ay, reach)
        if (feet !== undefined) return [cx + dx + .5, feet, cz + dz + .5]
      }
    }
  }
}
