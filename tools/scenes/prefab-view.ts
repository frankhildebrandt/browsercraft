import { isSolid } from '../../src/blocks/catalog'
import type { Vec3 } from '../../src/world/grid'
import type { IslandPrefab } from '../../src/world/prefabs/island/island-prefab'
import type { World } from '../../src/world/world'

/** Stop at the building itself, but count a cliff, tree or neighbouring site as an obstruction. */
function visibility(world: World, site: IslandPrefab, eye: Vec3, target: Vec3) {
  const [x, y, z] = eye
  const dx = target[0] - x, dy = target[1] - y, dz = target[2] - z
  const steps = Math.ceil(3 * Math.hypot(dx, dy, dz))
  for (let i = 0; i < steps; i++) {
    const t = i / steps
    const at: Vec3 = [Math.floor(x + dx * t), Math.floor(y + dy * t), Math.floor(z + dz * t)]
    const id = world.baseAt(...at)
    if (isSolid(id)) return site.writtenBlock(at) === id && t > .2 ? 1 : t
  }
  return 1
}

/** Prefer a three-quarter view from the entrance. Leave diving cameras under the surface. */
export function prefabView(world: World, site: IslandPrefab, first: Vec3, target: Vec3) {
  const submerged = site.design.site === 'reef'
  const shift = site.world(3, 0, 0)
  const dx = shift[0] - site.x, dz = shift[2] - site.z
  const [x, y, z] = target
  const score = (eye: Vec3) => {
    const center = visibility(world, site, eye, target)
    if (center < 1) return center
    return 1 + visibility(world, site, eye, [x + dx, y, z + dz]) + visibility(world, site, eye, [x - dx, y, z - dz])
  }
  let best = first, clear = score(first)
  for (const lift of submerged ? [0, 1] : [0, 4, 9, 15]) {
    for (const side of [1, -.4, .4, -1, 0]) {
      if (clear === 3) return best
      const u = Math.round(side * (site.width + 7))
      const [cx, , cz] = site.world(u, 0, submerged ? -site.length - 6 : site.length + 12)
      const ground = world.terrain.surface(cx, cz)
      const high = Math.max(ground + 2.2, site.y + 5.5) + lift
      const depth = Math.min(world.terrain.waterlineAt(cx, cz) - .6, Math.max(site.y + 2, ground + 1.2) + lift)
      const eye: Vec3 = [cx + .5, submerged ? depth : high, cz + .5]
      const visible = score(eye)
      if (visible > clear) {
        best = eye
        clear = visible
      }
    }
  }
  return best
}
