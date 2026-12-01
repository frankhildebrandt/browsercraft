import type { VoxelBrush } from '../prefabs/voxel-brush'
import type { MetroStop } from './network'
import { stairCell } from './stairs'

/** Close the space between stair flights and tie the street entrance into the hillside. */
export function stampStairFoundation(brush: VoxelBrush, stop: MetroStop, wall: number, ground: (x: number, z: number) => number) {
  if (!stop.enclosedStairs || stop.surface || stop.sharedEntrance !== undefined) return
  const street = stop.entrance[1] - 1
  const rise = street - stop.rail[1]
  const end = stop.straightStairs ? 11 + rise : 10 + (stop.trailApproach ?? 0)
  for (let u = stop.straightStairs ? 5 : -7; u <= end; u++) {
    const approach = u > (stop.straightStairs ? rise + 10 : 10)
    const narrow = stop.straightStairs && u < rise + 6
    const floor = narrow ? Math.min(street, stop.rail[1] + u - 5) : street
    for (let v = approach ? 1 : -2; v <= (approach ? 3 : narrow ? 2 : 6); v++) {
      const [x, , z] = stairCell(stop, u, floor, v)
      if (x < brush.minX || x > brush.maxX || z < brush.minZ || z > brush.maxZ) continue
      const base = ground(x, z) + 1
      if (base <= floor) brush.fill([x, base, z], [x, floor, z], wall)
    }
  }
}
