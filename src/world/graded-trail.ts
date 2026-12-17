import { architectureDirections } from '../blocks/geometry'
import { Block } from './block-ids'
import type { Vec3 } from './grid'
import type { MountainPoint } from 'slop3.js/terrain/ridge'
import { surveyTrailStyle, trailCurve, TRAIL_STYLE_LENGTH } from './trail-survey-style'
import { connectedTrail, trailWidths } from './trail-width'

export type TrailGround = (x: number, z: number) => Vec3 | undefined
export interface TrailCell {
  readonly at: Vec3
  readonly nativeY?: number
  readonly surface?: number
  readonly work?: 'deck' | 'tunnel' | 'suspension'
  readonly columnSupport?: boolean
  readonly ladder?: { readonly id: number; readonly top: number }
  stair?: number
}

export interface TrailRow {
  readonly center: Vec3
  readonly cells: readonly TrailCell[]
  readonly rail?: number
}

export const TRAIL_WIDTH = 4
export const trailKey = (x: number, z: number) => x + z * 65_536
const MAX_EARTHWORK = 9
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

/** Lay out full-width treads along a projected grade with at most one block of rise per row. */
export class GradedTrail {
  readonly centers: Vec3[]
  readonly cells: Map<number, TrailCell>

  private constructor(readonly rows: readonly TrailRow[], readonly axis: 0 | 2) {
    this.centers = rows.map(row => row.center)
    this.cells = new Map(rows.flatMap(row => row.cells.map(cell => [trailKey(cell.at[0], cell.at[2]), cell] as const)))
  }

  static survey(points: readonly MountainPoint[], ground: TrailGround, width = TRAIL_WIDTH, landings = false,
    styleSeed?: number, winding = true) {
    const start = points[0], end = points.at(-1)!
    const axis = Math.abs(end[0] - start[0]) >= Math.abs(end[1] - start[1]) ? 0 : 1
    const side = axis === 0 ? 1 : 0
    const sign = Math.sign(end[axis] - start[axis])
    if (!sign || points.some((point, index) => index > 0 && sign * (point[axis] - points[index - 1][axis]) < 0)) return
    const length = Math.abs(end[axis] - start[axis])
    if (length < 2) return
    const bend = styleSeed !== undefined && winding ? trailCurve(styleSeed, start, length) : undefined
    const centers: Vec3[] = []
    for (let step = 0, segment = 1; step <= length; step++) {
      const position = start[axis] + step * sign
      while (segment < points.length - 1 && sign * (position - points[segment][axis]) > 0) segment++
      const a = points[segment - 1], b = points[segment]
      const t = b[axis] === a[axis] ? 1 : (position - a[axis]) / (b[axis] - a[axis])
      const offset = Math.round(a[side] + (b[side] - a[side]) * t + (bend?.(step) ?? 0))
      const center = ground(axis === 0 ? position : offset, axis === 1 ? position : offset)
      if (!center || (centers.length && Math.abs(center[side * 2] - centers.at(-1)![side * 2]) >= width)) return
      centers.push(center)
    }
    const [firstY, lastY] = [centers[0][1], centers.at(-1)![1]]
    const rise = lastY - firstY
    if (Math.abs(rise) > length - 2 * Number(landings)) return
    const slope = rise < 0 ? -1 : 1
    const floors: number[] = [firstY]
    for (let i = 1; i < centers.length; i++) {
      const previous = floors.at(-1)!
      const remaining = Math.max(0, length - i - Number(landings))
      floors.push(landings && i === 1 ? firstY : slope * clamp(slope * centers[i][1],
        Math.max(slope * previous, slope * lastY - remaining), Math.min(slope * (previous + slope), slope * lastY)))
    }
    const uphill = architectureDirections.findIndex(([dx, dz]) => (axis === 0 ? dx : dz) === sign * slope)
    if (styleSeed !== undefined) {
      return this.variedTrail(centers, floors, side === 0 ? 0 : 2, slope, uphill, styleSeed, ground, width)
    }
    const rows: TrailRow[] = []
    for (const [i, [x, , z]] of centers.entries()) {
      const y = floors[i]
      const stepUp = floors[i + slope] === y + 1
      const cells: TrailCell[] = []
      for (let lane = -Math.floor((width - 1) / 2); lane <= Math.floor(width / 2); lane++) {
        const at = ground(x + (axis === 1 ? lane : 0), z + (axis === 0 ? lane : 0))
        if (!at || Math.abs(at[1] - y) > MAX_EARTHWORK) return
        cells.push({ at: [at[0], y, at[2]], nativeY: at[1], stair: stepUp ? Block.StoneStairs + uphill : undefined })
      }
      rows.push({ center: [x, y, z], cells })
    }
    return new GradedTrail(rows, axis === 0 ? 0 : 2)
  }

  private static variedTrail(centers: readonly Vec3[], floors: readonly number[], side: 0 | 2,
    slope: number, uphill: number, seed: number, ground: TrailGround, width: number) {
    const offset = (at: Vec3, distance: number) =>
      ground(at[0] + (side === 0 ? distance : 0), at[2] + (side === 2 ? distance : 0))
    const ledges = new Map<number, number>()
    const choices = centers.map((center, i) => {
      const y = floors[i]
      const section = Math.floor(i / TRAIL_STYLE_LENGTH)
      const anchor = centers[Math.min(centers.length - 1, section * TRAIL_STYLE_LENGTH + 13)]
      if (!ledges.has(section)) {
        const depth = (distance: number) => anchor[1] - (offset(anchor, distance)?.[1] ?? anchor[1] - 9)
        ledges.set(section, Math.min(depth(-8), depth(8)))
      }
      const style = surveyTrailStyle(seed, anchor, i, centers.length, ledges.get(section)!, width)
      const lanes = Array.from({ length: width }, (_, i) => i - Math.floor((width - 1) / 2)).map(lane => {
        const cell = offset(center, lane)
        if (!cell || Math.abs(cell[1] - y) > MAX_EARTHWORK) return
        const at: Vec3 = [cell[0], y, cell[2]]
        return { at, nativeY: cell[1], surface: style.surface,
          stair: floors[i + slope] === y + 1 ? style.stairs + uphill : undefined }
      })
      return trailWidths([center[0], y, center[2]], lanes, style)
    })
    const rows = connectedTrail(choices, side)
    return rows && new GradedTrail(rows, side === 0 ? 2 : 0)
  }
}
