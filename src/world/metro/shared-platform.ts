import { Block } from '../block-ids'
import type { Vec3 } from '../grid'
import type { VoxelBrush } from '../prefabs/voxel-brush'
import type { MetroStop } from './network'

export function sharedMetroDoor(stop: MetroStop, returning = false) {
  return stop.sharedPlatform === (returning ? 'returning' : 'primary')
}

export function railAtSharedPlatform(stop: MetroStop) {
  return stop.sharedPlatform === 'returning' && stop.oppositeRail ? stop.oppositeRail : stop.rail
}

/** Open a common island platform between the neighboring tracks at a parallel interchange. */
export function stampSharedPlatform(brush: VoxelBrush, a: MetroStop, b: MetroStop) {
  const [x, y, z] = railAtSharedPlatform(a).map(Math.floor)
  const [bx, , bz] = railAtSharedPlatform(b).map(Math.floor)
  const span = a.axis === 0 ? bz - z : bx - x
  const side = Math.sign(span)
  const at = (along: number, across: number, up: number): Vec3 => a.axis === 0 ? [x + along, y + up, z + side * across]
    : [x + side * across, y + up, z + along]
  const gap = Math.abs(span)
  brush.fill(at(-10, 1, -1), at(10, gap - 1, 6), Block.GraniteAshlar)
  brush.fill(at(-9, 1, 0), at(9, gap - 1, 5), Block.Air)
  brush.fill(at(-9, 2, 0), at(9, gap - 2, 0), Block.SlateMosaic)
  for (const edge of [2, gap - 2]) brush.fill(at(-9, edge, 0), at(9, edge, 0), Block.BrassPanel)
  for (const along of [-7, 0, 7]) brush.write(...at(along, Math.floor(gap / 2), 6), Block.MetroCeilingLight)
}
