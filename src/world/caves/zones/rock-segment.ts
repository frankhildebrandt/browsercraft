import type { VoxelBrush } from 'slop3.js/voxel/brush'
import { Block } from '../../block-ids'
import type { Vec3 } from '../../grid'
import { isLava } from '../../lava-level'
import { isWater } from '../../water-level'

const open = (block: number) => block === Block.Air || isWater(block) || isLava(block)

export interface SegmentShape {
  readonly from: Vec3
  readonly to: Vec3
  /** Radius at both ends. */
  readonly radii: readonly [from: number, to: number]
  readonly block: number
  /** Material of the last stretch before `to`. */
  readonly tip?: number
  /** Cut the end at `from` off flat instead of rounding it. */
  readonly flat?: boolean
}

const TIP = .9

/** A tapered rod between two points. Crystals, bones, mushrooms, pillars and stone arches are all made of these. */
export class RockSegment {
  readonly minX: number
  readonly maxX: number
  readonly minZ: number
  readonly maxZ: number
  private readonly minY: number
  private readonly maxY: number

  constructor(private readonly shape: SegmentShape) {
    const { from, to, radii } = shape
    const reach = Math.max(...radii)
    const low = (axis: 0 | 1 | 2) => Math.floor(Math.min(from[axis], to[axis]) - reach)
    const high = (axis: 0 | 1 | 2) => Math.ceil(Math.max(from[axis], to[axis]) + reach)
    this.minX = low(0); this.maxX = high(0)
    this.minY = low(1); this.maxY = high(1)
    this.minZ = low(2); this.maxZ = high(2)
  }

  /** Fill the open space along the rod. Rock that already stands there stays. */
  stamp(brush: VoxelBrush) {
    const { block, tip = block, flat, radii: [r0, r1] } = this.shape
    for (let z = Math.max(this.minZ, brush.minZ); z <= Math.min(this.maxZ, brush.maxZ); z++) {
      for (let x = Math.max(this.minX, brush.minX); x <= Math.min(this.maxX, brush.maxX); x++) {
        for (let y = this.minY; y <= this.maxY; y++) {
          const { along, distance } = this.nearest(x, y, z)
          if (flat && y < this.shape.from[1]) continue
          if (distance <= r0 + (r1 - r0) * along) brush.write(x, y, z, along > TIP ? tip : block, open)
        }
      }
    }
  }

  private nearest(x: number, y: number, z: number) {
    const { from: [ax, ay, az], to } = this.shape
    const dx = to[0] - ax, dy = to[1] - ay, dz = to[2] - az
    const along = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz)))
    return { along, distance: Math.hypot(x - ax - dx * along, y - ay - dy * along, z - az - dz * along) }
  }
}
