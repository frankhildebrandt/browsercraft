import type { Terrain } from '../../terrain'
import { ALPINE_EXPEDITIONS_GENERATOR_VERSION, BRIDGED_SUMMITS_GENERATOR_VERSION, type Vec3 } from '../../grid'
import type { MountainPoint } from 'slop3.js/terrain/ridge'
import { Block } from '../../block-ids'
import { WATERLINE } from '../../ocean'
import { bridgeName } from '../../summit-name'
import riverBridge from './definitions/water/river-bridge'
import summitBridge from './definitions/mountain/summit-bridge'
import riftBridge from './definitions/rift-bridge'
import { IslandPrefab, type PrefabFit } from './island-prefab'
import { prefabPalette } from './palette'
import type { PrefabDesign } from './prefab-design'

type Axis = 0 | 1
interface Site { origin: Vec3; fit: PrefabFit; pair?: string }
const axes = [0, 1] as const
const distanceTo = (a: MountainPoint, b: MountainPoint) => Math.hypot(a[0] - b[0], a[1] - b[1])

function neighbouringIslets(islets: readonly MountainPoint[], reach: number) {
  return islets.flatMap((a, i) => islets.slice(i + 1).map((b, j) => ({ a, b, distance: distanceTo(a, b), pair: `${i}:${i + j + 1}` })))
    .filter(({ distance }) => distance <= reach).sort((a, b) => a.distance - b.distance)
}

/** A surveyed crossing keeps its deck above the gap with a usable landing at each end. */
class Survey {
  constructor(private readonly terrain: Terrain, private readonly x: number, private readonly z: number, private readonly axis: Axis) {}

  private point(along: number, across = 0): MountainPoint {
    return this.axis ? [this.x + along, this.z + across] : [this.x + across, this.z + along]
  }

  private ground(along: number, across = 0) { return this.terrain.surface(...this.point(along, across)) }

  fit(halfLength: number, halfWidth: number, minimum: number, dryDeck = false) {
    const a = this.ground(-halfLength), b = this.ground(halfLength), y = Math.max(a, b)
    if (Math.min(a, b) < minimum || Math.abs(a - b) > 2) return
    for (const end of [-halfLength, halfLength]) {
      const [x, z] = this.point(end)
      const outside = end + Math.sign(end)
      const landing = this.ground(outside)
      const water = this.terrain.waterlineAt(...this.point(outside))
      if (x < this.terrain.minX + 4 || x > this.terrain.maxX - 4 || z < this.terrain.minZ + 4 || z > this.terrain.maxZ - 4 ||
        Math.abs(y - landing) > 2 || landing <= water || (dryDeck && y <= water)) return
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

  wetChannel() {
    return [-4, 0, 4].every(offset => {
      const [x, z] = this.point(offset)
      return this.ground(offset) < this.terrain.waterlineAt(x, z)
    })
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

/** Fit an existing low bridge design at short channels between neighbouring islands. */
function* channelSites(terrain: Terrain, islets: readonly MountainPoint[]) {
  const pairs = neighbouringIslets(islets, 310)
  for (const { a: [ax, az], b: [bx, bz], distance, pair } of pairs.slice(0, 10)) {
    const axis: Axis = Math.abs(bx - ax) >= Math.abs(bz - az) ? 1 : 0
    const [x, z] = [Math.round((ax + bx) / 2), Math.round((az + bz) / 2)]
    let best: Site | undefined
    for (const side of [0, -12, 12, -24, 24, -42, 42]) for (const shift of [0, -12, 12, -26, 26]) {
      const px = x + (axis ? shift : side), pz = z + (axis ? side : shift)
      const survey = new Survey(terrain, px, pz, axis)
      if (!survey.wetChannel()) continue
      const floor = Math.max(WATERLINE, terrain.waterlineAt(px, pz)) + 1
      for (let reach = 8; reach <= Math.min(56, Math.floor(distance * .4)); reach++) {
        if (best && best.fit.halfLength <= reach) break
        const candidate = survey.fit(reach, 2, floor)
        if (!candidate || candidate.origin[1] > floor + 16) continue
        best = candidate
        break
      }
    }
    if (best) yield { ...best, pair }
  }
}

/** Survey both shorelines instead of requiring the middle of the strait to be known in advance. */
function coastalSite(terrain: Terrain, a: MountainPoint, b: MountainPoint, distance: number) {
  const axis: Axis = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? 1 : 0
  const along = axis ? 0 : 1, across = axis ? 1 : 0
  const min = Math.round(Math.min(a[along], b[along])), max = Math.round(Math.max(a[along], b[along]))
  const center = Math.round((a[across] + b[across]) / 2)
  const scan = Math.min(105, Math.round(distance * .35))
  const reach = 124
  const [dockX, , dockZ] = terrain.dock.trailHead
  const dryDeck = terrain.version >= BRIDGED_SUMMITS_GENERATOR_VERSION
  let best: Site | undefined, score = -Infinity
  for (let side = -scan; side <= scan; side += 3) {
    const cross = center + side
    const point = (at: number): MountainPoint => axis ? [at, cross] : [cross, at]
    const line = Int16Array.from({ length: max - min + 1 }, (_, i) => terrain.surface(...point(min + i)))
    for (let left = 1; left < line.length - 16; left++) {
      const y = line[left]
      if (y < WATERLINE || y > WATERLINE + 110 || Math.abs(line[left - 1] - y) > 2 || line[left + 1] > y + 2) continue
      let wet = 0
      for (let right = left + 1; right < Math.min(line.length - 1, left + reach * 2 + 1); right++) {
        const span = right - left, floor = Math.max(y, line[right])
        if (line[right] < WATERLINE - 2) wet++
        if (line[right] > y + 2) break
        if (span < 16 || span % 2 || wet < 10 || wet * 2 < span || Math.abs(y - line[right]) > 2 ||
          Math.abs(floor - line[right + 1]) > 2) continue
        const start = point(min + left), end = point(min + right)
        const rating = floor * 1.2 - span - Math.min(Math.hypot(start[0] - dockX, start[1] - dockZ),
          Math.hypot(end[0] - dockX, end[1] - dockZ)) * .14
        if (rating <= score) continue
        const [x, z] = point(min + (left + right) / 2)
        const candidate = new Survey(terrain, x, z, axis).fit(span / 2, span <= 88 ? 2 : 3, WATERLINE, dryDeck)
        if (candidate) {
          best = candidate
          score = rating
        }
      }
    }
  }
  return best
}

export function planBridges(terrain: Terrain, islets: readonly MountainPoint[], seed: number) {
  const bridges: IslandPrefab[] = []
  const crossed = new Set<string>()
  const names = new Set<string>()
  const build = (site: Site | undefined, design: PrefabDesign) => {
    if (!site || site.pair && crossed.has(site.pair)) return
    const { origin, fit } = site
    const hue = (seed >>> 12) % 24
    const bridge = new IslandPrefab(design, origin, seed, prefabPalette(terrain.biome, design, hue),
      (x, z) => terrain.surface(x, z), fit)
    if (bridge.minX < terrain.minX || bridge.maxX > terrain.maxX || bridge.minZ < terrain.minZ || bridge.maxZ > terrain.maxZ) return
    if (bridge.minX <= 19 && bridge.maxX >= -19 && bridge.maxZ > 20) return
    if (bridges.some(other => other.minX <= bridge.maxX && other.maxX >= bridge.minX &&
      other.minZ <= bridge.maxZ && other.maxZ >= bridge.minZ)) return
    if (site.pair) crossed.add(site.pair)
    if (terrain.version >= ALPINE_EXPEDITIONS_GENERATOR_VERSION) {
      const name = bridgeName(origin, seed, names)
      names.add(name)
      bridge.describe('Brückenname', name)
    }
    bridges.push(bridge)
  }
  build(riverSite(terrain), riverBridge)
  build(summitSite(terrain, islets), summitBridge)
  build(riftSite(terrain), riftBridge)
  if (terrain.version >= ALPINE_EXPEDITIONS_GENERATOR_VERSION && !bridges.some(bridge => bridge.design === summitBridge)) {
    for (const site of channelSites(terrain, islets)) {
      build(site, riverBridge)
      if (bridges.length >= 3) break
    }
    // Broad alpine islets can have a short strait even when their summits are far apart.
    const alpine = terrain.biome === 'alpen' && terrain.version >= BRIDGED_SUMMITS_GENERATOR_VERSION
    const pairs = neighbouringIslets(islets, alpine ? 780 : 600)
    for (const { a, b, distance, pair } of pairs.slice(0, 6)) {
      if (bridges.length >= 3) break
      if (crossed.has(pair)) continue
      const site = coastalSite(terrain, a, b, distance)
      if (site) build({ ...site, pair }, site.fit.halfLength > 44 ? summitBridge : riverBridge)
    }
  }
  return bridges
}
