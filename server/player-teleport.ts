import { bodyBounds, bodyClear, bodyInLava } from '../src/game/player'
import { HEIGHT, MIN_Y } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import type { World } from '../src/world/world'

const verticalOffsets = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, -7, -8]
const horizontalOffsets: [number, number][] = []
for (let radius = 1; radius <= 4; radius++) {
  for (let dz = -radius; dz <= radius; dz++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) === radius) horizontalOffsets.push([dx, dz])
    }
  }
}

/** Find nearby standing room, including the exact floor heights of slabs and stairs. */
export function teleportLanding(world: World, [x, y, z]: Vec3, occupied: readonly Vec3[]): Vec3 | undefined {
  const bodies = occupied.map(bodyBounds)
  for (const dy of verticalOffsets) {
    for (const [dx, dz] of horizontalOffsets) {
      const px = Math.floor(x) + dx + .5, pz = Math.floor(z) + dz + .5
      if (!world.contains(Math.floor(px), Math.floor(pz))) continue
      for (const floor of [0, .5]) {
        const py = Math.floor(y + .01) + dy + floor
        const position: Vec3 = [px, py, pz]
        const [lo, hi] = bodyBounds(position)
        if (py <= MIN_Y || hi[1] > HEIGHT || !bodyClear(position, world.read) ||
          bodyClear([px, py - .025, pz], world.read) || world.submerged(...position) || bodyInLava(position, world.read) ||
          bodies.some(([min, max]) => lo.every((v, axis) => v < max[axis] && hi[axis] > min[axis]))) continue
        return position
      }
    }
  }
}
