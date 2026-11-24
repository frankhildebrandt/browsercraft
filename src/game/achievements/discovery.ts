import { blocks } from '../../blocks/catalog'
import { UNKNOWN, type Vec3 } from '../../world/grid'
import type { LandmarkView } from '../../world/prefabs/island/landmark-view'
import { raycast } from '../../world/raycast'
import type { World } from '../../world/world'

const REACH = 10
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))

/** Check the built parts near the player so mountains and closed walls can hide a landmark. */
export function canDiscover(world: World, eye: Vec3, site: LandmarkView) {
  const nearest: Vec3 = [clamp(eye[0], site.minX, site.maxX + 1),
    clamp(eye[1], site.minY, site.topY + 1), clamp(eye[2], site.minZ, site.maxZ + 1)]
  if (Math.hypot(eye[0] - nearest[0], eye[1] - nearest[1], eye[2] - nearest[2]) > REACH) return false
  const underfoot = raycast(eye, [0, -1, 0], world.read, 3)
  if (underfoot && site.writtenBlock(underfoot.cell) === underfoot.block) return true
  const center: Vec3 = [site.x + .5, site.y + 1.5, site.z + .5]
  for (const [x, z] of [[nearest[0] + Math.sign(center[0] - nearest[0]) * .6, nearest[2] + Math.sign(center[2] - nearest[2]) * .6],
    [center[0], center[2]], [center[0] * .5 + nearest[0] * .5, center[2] * .5 + nearest[2] * .5]]) {
    for (const y of [center[1], nearest[1] + .2, clamp(center[1] + 3, site.minY + .5, site.topY + .5)]) {
      const hit = raycast(eye, [x - eye[0], y - eye[1], z - eye[2]], world.read, REACH)
      if (hit && site.writtenBlock(hit.cell) === hit.block) return true
    }
  }
  return false
}

export function canSeeCave(world: World, eye: Vec3, [x, y, z]: Vec3) {
  const dx = x + .5 - eye[0], dy = y + 1.5 - eye[1], dz = z + .5 - eye[2]
  const steps = Math.ceil(Math.hypot(dx, dy, dz) * 2)
  if (steps > REACH * 2) return false
  for (let i = 1; i <= steps; i++) {
    const id = world.read(Math.floor(eye[0] + dx * i / steps), Math.floor(eye[1] + dy * i / steps),
      Math.floor(eye[2] + dz * i / steps))
    if (id === UNKNOWN || blocks[id]?.occludes) return false
  }
  return true
}
