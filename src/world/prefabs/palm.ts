import { Block } from '../block-ids'
import { hashAt } from '../noise'
import { PALM_FROND_REACH, palmOffset, palmProfile } from '../palm-shape'
import { trunkHeight } from '../tree-crowns'
import type { TreeAnchor } from '../tree-crowns'
import type { ReplaceRule, VoxelBrush } from 'slop3.js/voxel/brush'

/** Connect each horizontal step before rising or lowering into the next voxel layer. */
export function stampPalm(column: VoxelBrush, tree: TreeAnchor, seed: number, replace: ReplaceRule) {
  const { x, y, z, log, leaves, snow, height } = tree
  const profile = palmProfile(tree)
  const trunk = trunkHeight('palm', height)
  let step = 0
  for (let rise = 1; rise <= trunk; rise++) {
    const progress = (rise - 1) / (trunk - 1)
    const target = Math.floor(progress ** profile.curve * profile.steps)
    for (let link = step; link <= target; link++) {
      const [dx, dz] = palmOffset(profile, link)
      column.write(x + dx, y + rise, z + dz, log, replace)
    }
    step = target
  }

  const [tipX, tipZ] = palmOffset(profile, step)
  const crownX = x + tipX, crownZ = z + tipZ, top = y + trunk
  column.write(crownX, top + 1, crownZ, leaves, replace)
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    if (dx || dz) stampFrond(crownX, top + 1, crownZ, dx, dz)
  }
  if (snow) column.write(crownX, top + 2, crownZ, Block.Snow, replace)

  function stampFrond(cx: number, cy: number, cz: number, dx: number, dz: number) {
    const diagonal = dx !== 0 && dz !== 0
    const variation = hashAt(x + dx, y, z + dz, seed)
    const reach = PALM_FROND_REACH - Number(variation < .42) - Number(diagonal)
    let previous = cy
    for (let distance = 1; distance <= reach; distance++) {
      const xx = cx + dx * distance, zz = cz + dz * distance
      const next = cy - Math.max(0, distance - (variation > .57 ? 2 : 1))
      if (diagonal) column.write(xx, previous, zz - dz, leaves, replace)
      column.write(xx, previous, zz, leaves, replace)
      if (next < previous) column.write(xx, next, zz, leaves, replace)
      previous = next
    }
  }
}
