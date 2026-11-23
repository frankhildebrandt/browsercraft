import { Block } from './block-ids'
import type { Vec3 } from './grid'
import { isLeafLitter } from './tree-seeds'
import { CARDINALS } from './water-level'
import type { World } from './world'

/** Spread along connected litter before using a longer fall when the ground drops away. */
export function leafLanding(world: World, origin: Vec3): Vec3 | undefined {
  const [x, y, z] = origin
  const frontier: Vec3[] = [origin]
  const seen = new Set([`${x},${z}`])
  let lowerGround: Vec3 | undefined
  for (const [cx, , cz] of frontier) {
    for (const [dx, dz] of CARDINALS) {
      const nx = cx + dx, nz = cz + dz
      const key = `${nx},${nz}`
      if (seen.has(key) || Math.abs(nx - x) + Math.abs(nz - z) > 4) continue
      seen.add(key)
      if (!world.inBounds(nx, y, nz) || world.dock.voxel(nx, y, nz) !== undefined) continue
      const id = world.voxelAt(nx, y, nz)
      if (isLeafLitter(id)) frontier.push([nx, y, nz])
      else if (id === Block.Air && world.voxelAt(nx, y + 1, nz) === Block.Air) {
        const below = world.voxelAt(nx, y - 1, nz)
        if (isLeafLitter(below)) continue
        if (below !== Block.Air) return [nx, y, nz]
        lowerGround ??= [nx, y, nz]
      }
    }
  }
  return lowerGround
}
