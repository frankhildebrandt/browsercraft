import { Block } from '../block-ids'
import { trailKey } from '../graded-trail'
import { HEIGHT, type Vec3 } from '../grid'
import { hashAt } from '../noise'
import { WATERLINE } from '../ocean'
import type { VoxelBrush } from 'slop3.js/voxel/brush'
import type { CaveEntrance, MouthGround } from './cave-mouth'

interface Cut { readonly x: number; readonly z: number; readonly floor: number }

interface RiftPlan {
  readonly name: string
  readonly center: readonly [x: number, z: number]
  readonly heading: number
  readonly length: number
  readonly width: number
  /** Lowest floor the rift may reach. */
  readonly lowest: number
  readonly depth: number
  readonly drowned: boolean
}

const SHALLOWS = 4
/** Rock a crack has to split at every point of its course. */
const SHALLOWEST = 10
const KELP = 9

/** A crack open to the sky or the sea. Both ends ramp down one block per step, so nobody gets trapped. */
export class OpenRift {
  readonly cuts = new Map<number, Cut>()
  readonly entrance: CaveEntrance
  /** Middle of the crack at its deepest floor. */
  readonly foot: Vec3

  private constructor(private readonly drowned: boolean, line: readonly Vec3[], name: string) {
    const [x, y, z] = line.reduce((low, at) => at[1] < low[1] ? at : low)
    this.foot = [x, y, z]
    const { length } = line
    this.entrance = { name, approach: line[0], opening: line[Math.floor(length / 2)], kind: drowned ? 'blue-hole' : 'rift' }
  }

  static survey(plan: RiftPlan, seed: number, ground: MouthGround): OpenRift | undefined {
    const line = riftLine(plan, seed, ground)
    if (!line) return
    const rift = new OpenRift(plan.drowned, line, plan.name)
    const nearest = new Map<number, number>()
    for (const [i, [x, floor, z]] of line.entries()) {
      const half = plan.width * Math.sin((i + 1) / (line.length + 1) * Math.PI) ** .7 + hashAt(i, 8501, x, seed) * .7
      const reach = Math.ceil(half)
      for (let dz = -reach; dz <= reach; dz++) for (let dx = -reach; dx <= reach; dx++) {
        const distance = Math.hypot(dx, dz)
        if (distance > half + .3) continue
        const px = x + dx, pz = z + dz
        if (!openGround(plan, ground, px, pz)) {
          if (distance < 2) return
          continue
        }
        const key = trailKey(px, pz)
        if (distance >= (nearest.get(key) ?? Infinity)) continue
        nearest.set(key, distance)
        const ledge = distance > half - 1 && half > 2 ? 1 + Math.floor(hashAt(px, 8502, pz, seed) * 3) : 0
        rift.cut(px, pz, floor + ledge, ground.surface(px, pz))
      }
    }
    return rift
  }

  /** The nearest point on the course decides each column, which keeps the ramps at one block per step. */
  private cut(x: number, z: number, floor: number, surface: number) {
    const key = trailKey(x, z)
    if (surface > floor) this.cuts.set(key, { x, z, floor })
    else this.cuts.delete(key)
  }

  surface(x: number, z: number) { return this.cuts.get(trailKey(x, z))?.floor }

  stamp(brush: VoxelBrush, rock: number, surface: (x: number, z: number) => number) {
    for (const { x, z, floor } of this.cuts.values()) {
      if (x < brush.minX || x > brush.maxX || z < brush.minZ || z > brush.maxZ) continue
      brush.write(x, floor, z, rock)
      if (this.drowned) brush.fill([x, floor + 1, z], [x, Math.min(WATERLINE - 1, surface(x, z) + KELP), z], Block.Water)
      else brush.fill([x, floor + 1, z], [x, HEIGHT - 1, z], Block.Air)
    }
  }
}

/** Rock kept between a dry crack and the nearest lake or river. */
const SHORE = 3
const around = [[0, 0], [SHORE, 0], [-SHORE, 0], [0, SHORE], [0, -SHORE]] as const

function openGround(plan: RiftPlan, ground: MouthGround, x: number, z: number) {
  return around.every(([dx, dz]) => suits(plan, ground, x + dx, z + dz))
}

function suits({ drowned }: RiftPlan, ground: MouthGround, x: number, z: number) {
  if (ground.blocked(x, z)) return false
  const water = ground.dry(x, z), surface = ground.surface(x, z)
  return drowned ? water === WATERLINE && surface <= WATERLINE - SHALLOWS : surface > water + 2
}

/** Lay out the floor along the crack, sinking from both ends towards the middle. */
function riftLine(plan: RiftPlan, seed: number, ground: MouthGround): Vec3[] | undefined {
  const { center: [cx, cz], heading, length, depth, lowest } = plan
  const line: Vec3[] = []
  let x = cx - Math.cos(heading) * length / 2, z = cz - Math.sin(heading) * length / 2
  for (let i = 0; i <= length; i++) {
    const at: Vec3 = [Math.round(x), 0, Math.round(z)]
    const surface = ground.surface(at[0], at[2])
    if (surface < lowest + SHALLOWEST || !openGround(plan, ground, at[0], at[2])) return
    at[1] = Math.max(lowest, surface - depth)
    const last = line.at(-1)
    if (last?.[0] !== at[0] || last[2] !== at[2]) line.push(at)
    const course = heading + Math.sin(i / length * 5 + hashAt(cx, 8503, cz, seed) * 6) * .45
    x += Math.cos(course)
    z += Math.sin(course)
  }
  for (const end of [line[0], line.at(-1)!]) end[1] = ground.surface(end[0], end[2])
  for (let i = 1; i < line.length; i++) line[i][1] = Math.max(line[i][1], line[i - 1][1] - 1)
  for (let i = line.length - 2; i >= 0; i--) line[i][1] = Math.max(line[i][1], line[i + 1][1] - 1)
  if (splits(line, ground)) return line
}

/** On steep slopes the gentle ramps leave the ground. Only accept a course that stays deep all along its middle half. */
function splits(line: readonly Vec3[], ground: MouthGround) {
  const quarter = Math.floor(line.length / 4)
  return line.slice(quarter, -quarter).every(([x, floor, z]) => ground.surface(x, z) >= floor + SHALLOWEST - 3)
}
