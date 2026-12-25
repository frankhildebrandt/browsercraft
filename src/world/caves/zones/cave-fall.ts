import type { VoxelBrush } from 'slop3.js/voxel/brush'
import { blocks } from '../../../blocks/catalog'
import { Block } from '../../block-ids'
import type { Vec3 } from '../../grid'
import { flowingLava, LAVA_STRENGTH } from '../../lava-level'
import { RIVER_WATER } from '../../water-level'

const RADIUS = 1.3
const POOL = 2.7

const air = (block: number) => block === Block.Air
const rock = (block: number) => blocks[block]?.occludes === true && block !== Block.Base

export interface FallShape {
  /** Where the fall meets its lake or its pool. */
  readonly foot: Vec3
  readonly top: number
  readonly lava: boolean
  /** Sink a pool into dry ground and let its bed glow, so the water shows in the dark. */
  readonly pool: boolean
}

/**
 * A stream that drops from the ceiling of a cavern. Water is the still river kind and lava the moving kind,
 * so neither spreads until somebody digs beside it.
 */
export class CaveFall {
  readonly minX: number
  readonly maxX: number
  readonly minZ: number
  readonly maxZ: number

  constructor(private readonly shape: FallShape) {
    const { foot: [x, , z] } = shape
    const reach = Math.ceil(POOL)
    this.minX = x - reach
    this.maxX = x + reach
    this.minZ = z - reach
    this.maxZ = z + reach
  }

  stamp(brush: VoxelBrush) {
    const { foot: [cx, foot, cz], top, lava, pool } = this.shape
    const stream = lava ? flowingLava(LAVA_STRENGTH) : RIVER_WATER
    if (pool) for (const [dx, dz] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) brush.write(cx + dx, foot - 2, cz + dz, Block.LitTidePrism, rock)
    for (let z = this.minZ; z <= this.maxZ; z++) for (let x = this.minX; x <= this.maxX; x++) {
      const distance = Math.hypot(x - cx, z - cz)
      if (pool && distance <= POOL) brush.write(x, foot - 1, z, stream, rock)
      if (distance <= RADIUS) brush.fill([x, foot, z], [x, top, z], stream, air)
    }
  }
}
