import { architectureDirections } from '../../blocks/geometry'
import { Block } from '../block-ids'
import type { Vec3 } from '../grid'
import type { VoxelBrush } from '../prefabs/voxel-brush'
import { areaGap, trackBounds } from './grades'
import { stationFootprint, WIDE_METRO_PLATFORM_END, type MetroLine, type MetroStop } from './network'

/** The central stair fits between all four rails. Keep the public stair and third-line interchanges clear. */
export function canStackPlatforms(upper: MetroStop, lower: MetroStop, lines: MetroLine[]) {
  if (upper.transfer || upper.axis === lower.axis || upper.platform[lower.axis * 2] !== lower.platform[lower.axis * 2]) return false
  const delta = upper.platform[upper.axis * 2] - lower.platform[upper.axis * 2]
  if (Math.abs(delta) > WIDE_METRO_PLATFORM_END * 2) return false
  if (upper.sharedEntrance === undefined && delta > -22 && delta < 7) return false
  const center = stationFootprint(lower, -6, 6, 2, 14)
  return lines.every(line => {
    const gap = line.id === upper.line || line.id === lower.line ? 0 : 80
    return trackBounds(line).every(track => areaGap(center, track) > gap)
  })
}

/** Local coordinates face the upper platform. The landing below opens onto the other line's island. */
export function platformStair(upper: MetroStop, lower: MetroStop) {
  const axis = upper.axis
  const delta = upper.platform[axis * 2] - lower.platform[axis * 2]
  const sign = Math.sign(delta) || 1
  const [x, , z] = lower.platform.map(Math.floor)
  const cell = (u: number, y: number, v: number): Vec3 => axis === 0 ? [x + sign * u, y, z + v] : [x + v, y, z + sign * u]
  return { cell, sign, gap: Math.abs(delta) - WIDE_METRO_PLATFORM_END }
}

/** Seven risers per flight make a complete switchback per fourteen-block track separation. */
export function stampPlatformStair(brush: VoxelBrush, upper: MetroStop, lower: MetroStop) {
  const { cell, sign, gap } = platformStair(upper, lower)
  const top = upper.platform[1], bottom = lower.platform[1]
  const box = (u: number, y: number, v: number, end: number, h: number, side: number, block: number) =>
    brush.fill(cell(u, y, v), cell(end, h, side), block)
  if (gap > -5) {
    box(-5, top - 1, -5, gap - 1, top + 4, 5, Block.SlateAshlar)
    box(-4, top, -4, gap, top + 3, 4, Block.Air)
    box(-4, top - 1, -4, gap, top - 1, 4, Block.SlateMosaic)
    for (let u = -2; u < gap; u += 5) {
      for (const v of [-2, 2]) brush.write(...cell(u, top + 4, v), Block.MetroCeilingLight)
    }
  }
  box(-5, bottom - 1, -4, 5, top - 1, 4, Block.SlateAshlar)
  box(-5, top - 1, -4, 5, top - 1, 4, Block.SlateMosaic)
  let dir = 1
  for (let y = top; y > bottom; y -= 7) {
    const direction = architectureDirections.findIndex(d => d[upper.axis] === dir * sign)
    const lane = -2 * dir
    for (let step = 1; step <= 7; step++) {
      const u = dir * (4 - step), h = y - step
      box(u, h, lane - 1, u, h, lane + 1, Block.SlateAshlarStairs + direction)
      box(u, h + 1, lane - 1, u, h + 4, lane + 1, Block.Air)
      if (step === 5 && y !== top) brush.write(...cell(u, h + 5, lane), Block.MetroCeilingLight)
    }
    const u = -4 * dir, end = y - 7 === bottom ? 5 : u
    box(u, y - 8, -3, end, y - 8, 3, Block.SlateMosaic)
    box(u, y - 7, -3, end, y - 4, 3, Block.Air)
    brush.write(...cell(u, y - 3, 0), Block.MetroCeilingLight)
    dir = -dir
  }
  for (const v of [-4, 0]) box(-2, top, v, 3, top, v, Block.CopperFence)
  box(-2, top, -3, -2, top, -1, Block.CopperFence)
  box(5, bottom, -4, 5, bottom + 3, 4, Block.Air)
  box(-5, bottom, -3, 4, bottom + 3, -1, Block.Air)
  box(-5, bottom - 1, -3, 4, bottom - 1, -1, Block.SlateMosaic)
  for (const u of [-4, 0, 4]) brush.write(...cell(u, bottom + 4, -2), Block.MetroCeilingLight)
  for (const v of [-4, 4]) {
    box(-4, bottom, v, 4, bottom, v, Block.CopperPanel)
    for (const u of [-4, 4]) box(u, bottom + 1, v, u, bottom + 3, v, Block.QuartzPillar)
  }
}
