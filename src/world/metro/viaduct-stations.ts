import type { Terrain } from '../terrain'
import { METRO_CLEARING_GENERATOR_VERSION } from '../grid'
import { trailKey, type TrailCell } from '../graded-trail'
import { METRO_RAMP_RUN } from './grades'
import type { MetroCrossing, MetroLine, MetroStop } from './network'
import { railMode } from './open-rail-mode'
import { METRO_ENTRANCE_SPACING } from './station-access'
import { measureCircuit, railGap, railWindows, type RailWindows } from 'slop3.js/navigation/circuits'
import { stationFootprint } from './network'
import { viaductSite, viaductWalkway } from './viaduct-site'
import { protectedGradeLimit } from './transfer-grades'
import { metroWalkingRoutes } from './trail-stations'

interface Clearance { track: RailWindows[]; below: number; above?: number }
export type CoveredStation = Pick<MetroStop, 'entrance' | 'enclosedStairs' | 'straightStairs'> & { height: number }

/** Reserve grade-compatible elevated stops together, keeping existing transfer and tunnel heights fixed. */
export function planViaductStations(terrain: Terrain, lines: MetroLine[], stops: MetroStop[], seed: number, dockPath: readonly TrailCell[] = []) {
  const covered = new Map<MetroStop, CoveredStation>()
  const dock = new Map(dockPath.map(cell => [trailKey(cell.at[0], cell.at[2]), cell]))
  const routes = [dockPath.map(cell => cell.at), ...metroWalkingRoutes(terrain)]
  for (const line of lines) {
    if (railMode(seed, line.id) === 'underground') continue
    const circuits = [line.track, ...(line.reverse ? [line.reverse.track] : [])].map(measureCircuit)
    const protections: Clearance[] = []
    const reserve = (area: MetroCrossing, radius: number, below: number, above?: number) => {
      const track = railWindows(circuits, area, radius)
      if (track.some(circuit => circuit.spans.length)) protections.push({ track, below, above })
    }
    for (const box of line.crossings ?? []) reserve(box, 4, protectedGradeLimit(line, box, box))
    for (const p of terrain.surfacePrefabs) reserve([p.minX, p.minZ, p.maxX, p.maxZ], 6, p.minY - 9)
    for (const route of routes) for (const [x, y, z] of route) {
      const floor = viaductWalkway(terrain, dock, x, z)?.at[1] ?? y
      reserve([x, z, x, z], 6, floor - 8, floor + 7)
    }
    const stations = stops.filter(stop => stop.line === line.id).map(stop => {
      let site = viaductSite(terrain, stops, line, stop, dock)
      const track = railWindows(circuits, stationFootprint(stop), 5)
      if (site) {
        const height = site.height
        const blocked = protections.some(({ track: lock, below, above = Infinity }) => {
          const forced = height - railGap(track, lock) / METRO_RAMP_RUN
          return forced > below && forced < above
        })
        if (blocked) site = undefined
      }
      return { stop, site, track }
    })
    for (const [i, station] of stations.entries()) {
      if (!station.site) continue
      const [x, , z] = station.site.entrance
      if (stations.slice(0, i).some(other => other.site &&
        Math.hypot(x - other.site.entrance[0], z - other.site.entrance[2]) < METRO_ENTRANCE_SPACING)) station.site = undefined
    }
    for (let pass = 0; pass < stations.length; pass++) {
      let changed = false
      for (const station of stations) {
        if (!station.site) continue
        const height = station.site.height
        if (stations.some(other => other !== station && height >
          (other.site?.height ?? other.stop.rail[1]) + railGap(station.track, other.track) / METRO_RAMP_RUN)) {
          station.site = undefined
          changed = true
        }
      }
      if (!changed) break
    }
    for (const { stop, site } of stations) {
      if (!site) continue
      // A later full-width survey can require a tunnel too close for this elevated approach.
      if (terrain.version >= METRO_CLEARING_GENERATOR_VERSION) covered.set(stop, {
        height: stop.rail[1], entrance: stop.entrance, enclosedStairs: stop.enclosedStairs, straightStairs: stop.straightStairs,
      })
      stop.rail[1] = stop.oppositeRail![1] = site.height
      stop.platform[1] = site.height + 1
      stop.entrance = site.entrance
      stop.surface = stop.viaduct = true
      delete stop.enclosedStairs
      delete stop.straightStairs
    }
  }
  return covered
}
