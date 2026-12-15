import { Block as B } from '../../../../block-ids'
import { cedar, woodVariant } from '../../../../wood-species'
import type { PrefabBuilder } from '../../prefab-builder'
import { FLOORS, TOWER } from './shaft'

const tread = woodVariant(B.OakStairs, cedar)
const rail = woodVariant(B.OakFence, cedar)

/**
 * The lanes of the flights in climbing order: along the west, north, east and south wall. `at` maps the way along a
 * wall, which falls from 3 to -3 while climbing, and the distance from the tower's axis to a local column.
 */
const lanes = [
  { climb: 2, at: (u: number, r: number) => [-r, u] },
  { climb: 3, at: (u: number, r: number) => [-u, -r] },
  { climb: 0, at: (u: number, r: number) => [r, -u] },
  { climb: 1, at: (u: number, r: number) => [u, r] },
] as const

/** The inner lane beside the wall and the way positions of the first and last tread of every flight. */
const LANE = { r: TOWER.wall - 1, first: 1, last: -2 } as const

export const FLIGHTS = lanes.length

/** Columns in front of the first tread and behind the last one, for walking a flight in a test. */
export function flightEnds(flight: number) {
  const { at } = lanes[flight]
  return { foot: at(LANE.first + 1, LANE.r), head: at(LANE.last - 1, LANE.r) }
}

/**
 * One flight per storey, each along the next wall clockwise, so the opening over a flight never lies under the
 * next one and every tread keeps three clear blocks above it.
 */
export function wallStairs(p: PrefabBuilder) {
  for (const [flight, { climb, at }] of lanes.entries()) {
    const floor = FLOORS[flight], next = FLOORS[flight + 1]
    for (let u = LANE.first; u >= LANE.last; u--) {
      const [x, z] = at(u, LANE.r)
      const y = floor + 1 + LANE.first - u
      p.cell(x, next, z, B.Air)
      if (y > floor + 1) p.box(x, floor + 1, z, x, y - 1, z, B.CedarBoards)
      p.cell(x, y, z, tread + (p.rotation + climb) % 4)
      if (u > LANE.last) {
        const [rx, rz] = at(u, LANE.r - 1)
        p.cell(rx, next + 1, rz, rail)
      }
    }
    const [x, z] = at(LANE.first + 1, LANE.r)
    p.cell(x, next + 1, z, rail)
  }
}
