import type { Vec3 } from '../grid'
import { Block } from '../block-ids'
import type { VoxelBrush } from 'slop3.js/voxel/brush'

/** One still surface shared by every cavity of a network, so no pool ever stands beside open air. */
export interface CaveLiquid { readonly block: number; readonly level: number }

export interface CaveBounds {
  readonly minX: number
  readonly maxX: number
  readonly minZ: number
  readonly maxZ: number
  readonly minY: number
  readonly maxY: number
}

type Target = Pick<VoxelBrush, 'minX' | 'maxX' | 'minZ' | 'maxZ' | 'fill'>

/** Open rock inside a network's bounds, with liquid up to its level and air above. */
export class CaveCarver implements Target {
  readonly minX: number
  readonly maxX: number
  readonly minZ: number
  readonly maxZ: number

  constructor(private readonly brush: Target, private readonly bounds: CaveBounds, private readonly liquid?: CaveLiquid) {
    this.minX = Math.max(brush.minX, bounds.minX)
    this.maxX = Math.min(brush.maxX, bounds.maxX)
    this.minZ = Math.max(brush.minZ, bounds.minZ)
    this.maxZ = Math.min(brush.maxZ, bounds.maxZ)
  }

  fill([x0, y0, z0]: Vec3, [x1, y1, z1]: Vec3) {
    const bottom = Math.max(y0, this.bounds.minY), top = Math.min(y1, this.bounds.maxY)
    const surface = Math.min(top, this.liquid?.level ?? -Infinity)
    if (surface >= bottom) this.brush.fill([x0, bottom, z0], [x1, surface, z1], this.liquid!.block)
    const dry = Math.max(bottom, surface + 1)
    if (top >= dry) this.brush.fill([x0, dry, z0], [x1, top, z1], Block.Air)
  }
}
