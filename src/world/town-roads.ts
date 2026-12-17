import { Block } from './block-ids'
import type { IslandShape } from 'slop3.js/terrain/islands'
import { smoothRelief } from 'slop3.js/terrain/relief'
import { WATERLINE } from './ocean'
import { STREET_GRID, type UrbanDistrict } from './urban-layout'

type Height = (x: number, z: number) => number
export type RoadPoint = readonly [x: number, y: number, z: number]
const ROAD_HALF_WIDTH = 2.8
const GRADE_REACH = 16
const INDEX_SIZE = 32

/** Compare a direct alignment and curved alternatives, keeping the entire road on dry ground. */
export function planTownRoad(a: UrbanDistrict, b: UrbanDistrict, outline: IslandShape, surface: Height, network: TownRoads) {
  const [ax, az] = roadPort(a, b), [bx, bz] = roadPort(b, a)
  const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz)
  if (length <= 0 || Math.abs(a.height - b.height) > length * .28) return
  const count = Math.ceil(length / 12)
  let best: { points: RoadPoint[]; cost: number } | undefined
  for (const bend of [0, 20, -20, 45, -45, 78, -78, 115, -115]) {
    const points: RoadPoint[] = []
    let cost = Math.abs(bend) * .13
    for (let i = 0; i <= count; i++) {
      const t = i / count
      const curve = Math.sin(Math.PI * t) * bend
      const x = Math.round(ax + dx * t - dz / length * curve), z = Math.round(az + dz * t + dx / length * curve)
      const previous = points[i - 1]
      if (previous && !drySegment(previous[0], previous[2], x, z, outline, surface)) break
      const y = a.contains(x, z) ? a.height : b.contains(x, z) ? b.height : surface(x, z)
      if (previous) cost += Math.abs(y - previous[1])
      points.push([x, y, z])
    }
    if (points.length !== count + 1 || (best && cost >= best.cost)) continue
    const graded = gradeRoad(points)
    if (network.accepts(graded)) best = { points: graded, cost }
  }
  return best?.points
}

function roadPort(from: UrbanDistrict, to: UrbanDistrict) {
  const dx = to.x - from.x, dz = to.z - from.z
  const reach = Math.floor(from.radius / STREET_GRID) * STREET_GRID
  return Math.abs(dx) > Math.abs(dz) ? [from.x + Math.sign(dx) * reach, from.z] : [from.x, from.z + Math.sign(dz) * reach]
}

function drySegment(x: number, z: number, endX: number, endZ: number, outline: IslandShape, surface: Height) {
  const dx = endX - x, dz = endZ - z, length = Math.hypot(dx, dz)
  const samples = Math.max(1, Math.ceil(length / 4))
  for (let i = 0; i <= samples; i++) {
    const px = x + dx * i / samples, pz = z + dz * i / samples
    if (Math.abs(px) < 15 && pz > 21) return false
    if (outline.inlandDistance(px, pz) < 15 || surface(px, pz) <= WATERLINE + 3) return false
  }
  return true
}

/** Fit gentle grades from both ends while retaining local terrain variation. */
function gradeRoad(points: readonly RoadPoint[]): RoadPoint[] {
  const limit = (height: number, anchor: number, distance: number) =>
    Math.max(anchor - .31 * distance, Math.min(anchor + .31 * distance, height))
  const heights = points.map(point => point[1])
  for (let i = 1; i < points.length - 1; i++) {
    const [x, , z] = points[i], [px, , pz] = points[i - 1]
    heights[i] = limit(heights[i], heights[i - 1], Math.hypot(x - px, z - pz))
  }
  for (let i = points.length - 2; i > 0; i--) {
    const [x, , z] = points[i], [nx, , nz] = points[i + 1]
    heights[i] = limit(heights[i], heights[i + 1], Math.hypot(x - nx, z - nz))
  }
  return points.map(([x, , z], i) => [x, heights[i], z])
}

interface Segment { x: number; z: number; y: number; dx: number; dz: number; dy: number; inverse: number }
interface RoadSample { distance: number; height: number }

/** Keep road sampling local, including on the largest islands. */
export class TownRoads {
  private readonly patches = new Map<number, Segment[]>()

  constructor(readonly paths: readonly (readonly RoadPoint[])[]) {
    for (const path of paths) for (let i = 1; i < path.length; i++) {
      const [x, y, z] = path[i - 1], [nx, ny, nz] = path[i]
      const dx = nx - x, dz = nz - z
      if (!dx && !dz) continue
      const segment = { x, z, y, dx, dz, dy: ny - y, inverse: 1 / (dx ** 2 + dz ** 2) }
      for (let iz = this.patch(Math.min(z, nz) - GRADE_REACH); iz <= this.patch(Math.max(z, nz) + GRADE_REACH); iz++) {
        for (let ix = this.patch(Math.min(x, nx) - GRADE_REACH); ix <= this.patch(Math.max(x, nx) + GRADE_REACH); ix++) {
          const key = ix + iz * 65_536
          const patch = this.patches.get(key)
          if (patch) patch.push(segment)
          else this.patches.set(key, [segment])
        }
      }
    }
  }

  private patch(value: number) { return Math.floor(value / INDEX_SIZE) }

  private sample(x: number, z: number): RoadSample | undefined {
    const patch = this.patches.get(this.patch(x) + this.patch(z) * 65_536)
    if (!patch) return
    let nearest = GRADE_REACH ** 2, height = 0
    for (const part of patch) {
      const dx = x - part.x, dz = z - part.z
      const t = Math.max(0, Math.min(1, (dx * part.dx + dz * part.dz) * part.inverse))
      const distance = (dx - t * part.dx) ** 2 + (dz - t * part.dz) ** 2
      if (distance >= nearest) continue
      nearest = distance
      height = part.y + t * part.dy
    }
    if (nearest < GRADE_REACH ** 2) return { distance: Math.sqrt(nearest), height }
  }

  height(x: number, z: number, natural: number) {
    const road = this.sample(x, z)
    return road ? road.height + (natural - road.height) * smoothRelief(4, GRADE_REACH, road.distance) : natural
  }

  surface(x: number, z: number) {
    const road = this.sample(x, z)
    if (road && road.distance <= 4) return road.distance <= ROAD_HALF_WIDTH ? Block.Asphalt : Block.Concrete
  }

  reserves(x: number, z: number, margin: number) {
    const sample = this.sample(x, z)
    return sample !== undefined && sample.distance <= 4 + margin
  }

  /** Junctions may share pavement only where their grades agree. */
  accepts(path: readonly RoadPoint[]) {
    if (!this.paths.length) return true
    for (let i = 1; i < path.length; i++) {
      const [x, y, z] = path[i - 1], [nx, ny, nz] = path[i]
      const steps = Math.ceil(Math.hypot(nx - x, nz - z) * 2)
      for (let step = 0; step <= steps; step++) {
        const t = step / steps
        const other = this.sample(x + (nx - x) * t, z + (nz - z) * t)
        if (other && other.distance < 7 && Math.abs(other.height - (y + (ny - y) * t)) > .45) return false
      }
    }
    return true
  }
}
