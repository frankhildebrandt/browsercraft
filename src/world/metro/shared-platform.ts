import { Block } from '../block-ids'
import type { Vec3 } from '../grid'
import type { VoxelBrush } from '../prefabs/voxel-brush'
import type { MetroStop, RailPoint } from './network'
import { metroTransferLevel } from './stairs'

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

/** Leave the direct-transfer island by its own stair, clear of both track beds. */
export function sharedPlatformAccess(a: MetroStop, b: MetroStop) {
  const rail = railAtSharedPlatform(a), peer = railAtSharedPlatform(b)
  const x = Math.floor((rail[0] + peer[0]) / 2), z = Math.floor((rail[2] + peer[2]) / 2)
  const bottom = a.platform[1], level = metroTransferLevel(a)
  const rise = level - bottom
  const at = (step: number, across: number, y: number): Vec3 => a.axis === 0
    ? [x - 10 - step, y, z + across] : [x + across, y, z - 10 - step]
  const reserved: RailPoint[] = Array.from({ length: rise + 1 }, (_, step) => {
    const [sx, , sz] = at(step, 0, 0)
    return [sx, sz]
  })
  const [px, , pz] = at(rise + 6, 0, level)
  const port: RailPoint = [px, pz]
  const headroom = (brush: VoxelBrush) =>
    brush.fill(at(rise, -1, level), at(rise + 6, 1, level + 2), Block.Air)
  const stamp = (brush: VoxelBrush) => {
    for (let step = 0; step < rise; step++) {
      const y = bottom + step
      brush.fill(at(step, -2, y - 1), at(step, 2, y + 4), Block.GraniteAshlar)
      brush.fill(at(step, -1, y + 1), at(step, 1, y + 3), Block.Air)
      brush.fill(at(step, -1, y), at(step, 1, y), Block.StoneStairs + (a.axis === 0 ? 1 : 2))
      if (step % 5 === 2) brush.write(...at(step, 0, y + 4), Block.MetroCeilingLight)
    }
    brush.fill(at(rise, -2, level - 1), at(rise + 6, 2, level + 3), Block.GraniteAshlar)
    brush.fill(at(rise, -1, level - 1), at(rise + 6, 1, level - 1), Block.SlateMosaic)
    headroom(brush)
  }
  return { bottom: at(0, 0, bottom), port, reserved, stamp, headroom }
}
