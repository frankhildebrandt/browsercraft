import { METRO_RIGHT_OF_WAY_GENERATOR_VERSION } from '../grid'
import type { Terrain } from '../terrain'
import { stationFootprint, WIDE_METRO_TRACKS, type MetroCrossing, type RailPoint } from './network'

export const METRO_TERMINAL_RUN = 23
const shell = 5

function clearsHarbor(terrain: Terrain, [left, top, right, bottom]: MetroCrossing) {
  return !terrain.dock.reserves(left - shell, right + shell, top - shell, bottom + shell)
}

/** Leave room for both the railway shell and the full dock channel. */
export function trackClearsHarbor(terrain: Terrain, points: readonly RailPoint[]) {
  if (terrain.version < METRO_RIGHT_OF_WAY_GENERATOR_VERSION) return true
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1], [nx, nz] = points[i]
    if (!clearsHarbor(terrain, [Math.min(x, nx), Math.min(z, nz), Math.max(x, nx), Math.max(z, nz)])) return false
  }
  return true
}

/** A dock-side station may be the last stop before the return loop. */
export function dockTerminalClearsHarbor(terrain: Terrain, [x, z]: RailPoint, axis: 0 | 1, side: -1 | 1) {
  return terrain.version < METRO_RIGHT_OF_WAY_GENERATOR_VERSION || clearsHarbor(terrain,
    stationFootprint({ rail: [x, 0, z], axis, side }, -METRO_TERMINAL_RUN, METRO_TERMINAL_RUN, 0, WIDE_METRO_TRACKS))
}

/** Move a pair of track bends together, leaving straight approaches at both stations. */
export function harborBend(terrain: Terrain, from: RailPoint, to: RailPoint, axis: 0 | 1,
  preferred: number, offset: number, stagger: number) {
  if (terrain.version < METRO_RIGHT_OF_WAY_GENERATOR_VERSION) return preferred
  const lateral = 1 - axis
  const point = (along: number, across: number): RailPoint => axis === 0 ? [along, across] : [across, along]
  const clears = (bend: number, side: number) => trackClearsHarbor(terrain, [
    point(from[axis], from[lateral] + side), point(bend, from[lateral] + side),
    point(bend, to[lateral] + side), point(to[axis], to[lateral] + side),
  ])
  if (clears(preferred, 0) && clears(preferred + stagger, offset)) return preferred
  const room = METRO_TERMINAL_RUN
  const low = Math.min(from[axis], to[axis]) + room - Math.min(0, stagger)
  const high = Math.max(from[axis], to[axis]) - room - Math.max(0, stagger)
  for (let distance = 1; distance <= Math.max(preferred - low, high - preferred); distance++) {
    for (const bend of [preferred - distance, preferred + distance]) {
      if (bend >= low && bend <= high && clears(bend, 0) && clears(bend + stagger, offset)) return bend
    }
  }
  return preferred
}
