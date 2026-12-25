import { architectureDirections } from '../../../blocks/geometry'
import type { Vec3 } from '../../grid'
import type { HatchSite } from './hatch-site'

export type Point = readonly [x: number, z: number]
/** Straight stretch of a tunnel, walked from `from` towards `side`. */
export interface Leg { readonly from: Point; readonly side: number; readonly length: number }

/** Shaft with its ladder leaning on `wall`, opposite the mouth of the tunnel. */
export interface Shaft { readonly at: Vec3; readonly wall: number }

export interface PassageRoute {
  readonly legs: readonly Leg[]
  readonly shafts: readonly Shaft[]
}

export const along = ([x, z]: Point, side: number, distance: number): Point =>
  [x + architectureDirections[side][0] * distance, z + architectureDirections[side][1] * distance]
export const opposite = (side: number) => (side + 2) % 4

const straight = ([x, z]: Point, [tx, tz]: Point): Leg | undefined => {
  const length = Math.abs(tx - x) + Math.abs(tz - z)
  if (length) return { from: [x, z], length, side: x === tx ? tz > z ? 0 : 2 : tx > x ? 3 : 1 }
}

const climbable = ({ exits }: HatchSite, wall: number) => exits.includes(wall)

/** Join two hatches by a tunnel with at most one corner. */
export function* connectingRoutes(a: HatchSite, b: HatchSite): Generator<PassageRoute> {
  const start: Point = [a.at[0], a.at[2]], end: Point = [b.at[0], b.at[2]]
  for (const corner of [[end[0], start[1]], [start[0], end[1]]] as const) {
    const legs = [straight(start, corner), straight(corner, end)].filter(leg => leg !== undefined)
    if (!legs.length) continue
    const first = opposite(legs[0].side), last = legs.at(-1)!.side
    if (climbable(a, first) && climbable(b, last)) {
      yield { legs, shafts: [{ at: a.at, wall: first }, { at: b.at, wall: last }] }
    }
  }
}

/** Lead away from a lonely house to a dead end. */
export function* escapeRoutes(site: HatchSite, length: number): Generator<PassageRoute> {
  for (const wall of site.exits) {
    yield { legs: [{ from: [site.at[0], site.at[2]], side: opposite(wall), length }], shafts: [{ at: site.at, wall }] }
  }
}
