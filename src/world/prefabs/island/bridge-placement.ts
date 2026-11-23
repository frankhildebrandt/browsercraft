import type { Terrain } from '../../terrain'
import type { Vec3 } from '../../grid'
import type { MountainPoint } from '../../mountain-spine'
import { Block } from '../../block-ids'
import { WATERLINE } from '../../ocean'
import riverBridge from './definitions/water/river-bridge'
import summitBridge from './definitions/mountain/summit-bridge'
import riftBridge from './definitions/rift-bridge'
import { IslandPrefab, type PrefabFit } from './island-prefab'
import { prefabPalette } from './palette'
import type { PrefabDesign } from './prefab-design'

type Axis = 0 | 1
interface Site { origin: Vec3; fit: PrefabFit }
const axes = [0, 1] as const

/** A surveyed crossing keeps its deck above the gap with a usable landing at each end. */
class Survey {
  constructor(private readonly terrain: Terrain, private readonly x: number, private readonly z: number, private readonly axis: Axis) {}

  private point(along: number, across = 0): MountainPoint {
    return this.axis ? [this.x + along, this.z + across] : [this.x + across, this.z + along]
  }

  private ground(along: number, across = 0) { return this.terrain.surface(...this.point(along, across)) }

  fit(halfLength: number, halfWidth: number, minimum: number) {
    const a = this.ground(-halfLength), b = this.ground(halfLength), y = Math.max(a, b)
    if (Math.min(a, b) < minimum || Math.abs(a - b) > 2) return
    for (const end of [-halfLength, halfLength]) {
      const [x, z] = this.point(end)
      const outside = end + Math.sign(end)
      const landing = this.ground(outside)
      if (x < this.terrain.minX + 4 || x > this.terrain.maxX - 4 || z < this.terrain.minZ + 4 || z > this.terrain.maxZ - 4 ||
        Math.abs(y - landing) > 2 || landing <= this.terrain.waterlineAt(...this.point(outside))) return
      if (Math.abs(x) < 26 && z > 13) return
    }
    for (let offset = -halfLength; offset <= halfLength; offset++) {
      for (let cross = -halfWidth + 1; cross < halfWidth; cross++) {
        if (this.ground(offset, cross) > y) return
      }
    }
    const site: Site = { origin: [this.x, y, this.z], fit: { rotation: this.axis, halfLength, halfWidth } }
    return site
  }

  seaGap() {
    for (let offset = -5; offset <= 5; offset++) if (this.ground(offset) >= WATERLINE) return false
    return true
  }

  lavaGap() {
    for (let offset = -2; offset <= 2; offset++) {
      if (this.terrain.naturalSurfaceBlock(...this.point(offset)) !== Block.Lava) return false
    }
    return true
  }
}

function riftSite(terrain: Terrain) {
  const { rift } = terrain
  if (!rift) return
  for (const u of [0, 3, -3, 6, -6, 11, -11, 17, -17, 25, -25, 36, -36]) {
    for (const side of [0, -2, 2]) {
      const [x, z] = rift.point(u, side).map(Math.round)
      const survey = new Survey(terrain, x, z, rift.bridgeAxis)
      if (!survey.lavaGap()) continue
      for (let length = 10; length <= 40; length++) {
        const fit = survey.fit(length, 3, rift.lavaY + 12)
        if (fit) return fit
      }
    }
  }
}

function riverSite(terrain: Terrain) {
  for (const river of terrain.rivers) {
    const first = Math.ceil(river.points.length * .24), last = river.points.length - 2
    for (let i = first; i < last; i++) {
      const [sx, , sz] = river.points[i], [ex, , ez] = river.points[i + 1]
      const dx = ex - sx, dz = ez - sz
      const directions = Math.abs(dx) < Math.abs(dz) ? [1, 0] as const : axes
      for (const t of [0, .25, .5, .75]) {
        const x = Math.round(sx + dx * t), z = Math.round(sz + dz * t)
        const level = terrain.waterlineAt(x, z)
        if (level <= WATERLINE + 2) continue
        for (const axis of directions) {
          const survey = new Survey(terrain, x, z, axis)
          for (let reach = 6; reach <= 22; reach++) {
            const fit = survey.fit(reach, 2, level + 1)
            if (fit) return fit
          }
        }
      }
    }
  }
}

function summitSite(terrain: Terrain, islets: readonly MountainPoint[]) {
  if (terrain.biome !== 'alpen' || !islets.length) return
  let best: Site | undefined
  let score = -Infinity
  const nearest = (x: number, z: number) => islets.reduce((a, b) =>
    Math.hypot(x - a[0], z - a[1]) < Math.hypot(x - b[0], z - b[1]) ? a : b)
  for (const [index, [ax, az]] of islets.slice(0, -1).entries()) for (const [bx, bz] of islets.slice(index + 1)) {
    const distance = Math.hypot(bx - ax, bz - az)
    if (distance > 430) continue
    const radius = Math.min(90, distance * .36)
    for (let dz = -radius; dz <= radius; dz += 9) for (let dx = -radius; dx <= radius; dx += 9) {
      const x = Math.round((ax + bx) / 2 + dx), z = Math.round((az + bz) / 2 + dz)
      if (terrain.surface(x, z) >= WATERLINE - 2 || (Math.abs(x) < 27 && z > 8)) continue
      for (const axis of axes) {
        const survey = new Survey(terrain, x, z, axis)
        if (!survey.seaGap()) continue
        for (let length = 22; length < 121; length += 2) {
          const candidate = survey.fit(length, 3, WATERLINE + 50)
          if (!candidate) continue
          const dx = axis ? length : 0, dz = axis ? 0 : length
          if (nearest(x - dx, z - dz) === nearest(x + dx, z + dz)) continue
          const rating = candidate.origin[1] - length * .25
          if (rating > score) {
            score = rating
            best = candidate
          }
          break
        }
      }
    }
  }
  return best
}

export function planBridges(terrain: Terrain, islets: readonly MountainPoint[], seed: number) {
  const bridges: IslandPrefab[] = []
  const build = (site: Site | undefined, design: PrefabDesign) => {
    if (!site) return
    const { origin, fit } = site
    const hue = (seed >>> 12) % 24
    const bridge = new IslandPrefab(design, origin, seed, prefabPalette(terrain.biome, design, hue),
      (x, z) => terrain.surface(x, z), fit)
    if (bridge.minX < terrain.minX || bridge.maxX > terrain.maxX || bridge.minZ < terrain.minZ || bridge.maxZ > terrain.maxZ) return
    if (bridge.minX <= 19 && bridge.maxX >= -19 && bridge.maxZ > 20) return
    if (bridges.some(other => other.minX <= bridge.maxX && other.maxX >= bridge.minX &&
      other.minZ <= bridge.maxZ && other.maxZ >= bridge.minZ)) return
    bridges.push(bridge)
  }
  build(riverSite(terrain), riverBridge)
  build(summitSite(terrain, islets), summitBridge)
  build(riftSite(terrain), riftBridge)
  return bridges
}
