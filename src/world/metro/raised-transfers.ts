import type { Terrain } from '../terrain'
import { areaGap, distanceTo, METRO_RAMP_RUN, trackBounds } from './grades'
import { transferAreas } from './interchange'
import type { MetroCrossing, MetroLine, MetroStop } from './network'
import { railMode } from './open-rail-mode'
import { metroTransferLevel } from './stairs'
import { protectedGradeLimit } from './transfer-grades'
import { metroWalkingRoutes } from './trail-stations'
import { stationFootprint } from './network'

/** Lift the complete interchange and its two approach plates, preserving the original vertical spacing. */
export function raiseTransferStations(terrain: Terrain, lines: MetroLine[], stops: readonly MetroStop[], seed: number) {
  const tracks = lines.map(trackBounds)
  const walkingRoutes = metroWalkingRoutes(terrain)
  const transfers = stops.filter(stop => stop.interchange !== undefined)
  for (const id of new Set(transfers.map(stop => stop.interchange))) {
    const pair = transfers.filter(stop => stop.interchange === id)
    if (pair.length !== 2 || pair.some(stop => railMode(seed, stop.line) === 'underground')) continue
    const [a, b] = pair, gallery = metroTransferLevel(a)
    const [bounds] = transferAreas(pair)
    let lift = Math.min(a.entrance[1], b.entrance[1]) - gallery - 5
    for (let x = Math.floor(bounds[0]); lift > 0 && x <= bounds[2]; x++) {
      for (let z = Math.floor(bounds[1]); z <= bounds[3]; z++) lift = Math.min(lift, terrain.surface(x, z) - gallery - 4)
    }
    for (const route of walkingRoutes) for (const [x, pathY, z] of route) {
      if (distanceTo(bounds, x, z) <= 3) lift = Math.min(lift, pathY - gallery - 4)
    }
    for (const site of terrain.surfacePrefabs) {
      if (areaGap(bounds, [site.minX, site.minZ, site.maxX, site.maxZ]) === 0) lift = Math.min(lift, site.minY - gallery - 4)
    }
    const at = stationFootprint(a), bt = stationFootprint(b)
    const area: MetroCrossing = [Math.min(at[0], bt[0]), Math.min(at[1], bt[1]), Math.max(at[2], bt[2]), Math.max(at[3], bt[3])]
    for (const stop of pair) {
      const line = lines[stop.line], y = stop.rail[1]
      const lower = (height: number, distance: number) => {
        lift = Math.min(lift, Math.floor(height + distance / METRO_RAMP_RUN - y))
      }
      for (const other of stops) if (!pair.includes(other) && other.line === line.id) {
        lower(other.rail[1], areaGap(area, stationFootprint(other)))
      }
      for (const fixed of [...(line.surfaceStations ?? []), ...(line.surface ? [line.surface] : [])]) {
        lower(fixed.height, areaGap(area, fixed.area))
      }
      for (const other of lines) if (pair.every(member => member.line !== other.id)) {
        for (const track of tracks[other.id]) lower(protectedGradeLimit(line, area, track, 12), 0)
      }
      // Parallel transfer tracks must recover their individual elevations before a later crossing.
      if (a.rail[1] === b.rail[1]) for (const crossing of line.crossings ?? []) {
        lower(protectedGradeLimit(line, area, crossing, 8), 0)
      }
      for (const site of terrain.surfacePrefabs) {
        lower(site.minY - 8, areaGap(area, [site.minX, site.minZ, site.maxX, site.maxZ], 6))
      }
      for (const route of walkingRoutes) for (const [x, pathY, z] of route) {
        lower(pathY - 9, Math.max(0, distanceTo(area, x, z) - 7))
      }
    }
    if (lift < 3) continue
    for (const stop of pair) {
      const height = stop.rail[1] + lift
      ;(lines[stop.line].transferRises ??= []).push({ area, height })
      stop.rail[1] = stop.oppositeRail![1] = height
      stop.platform[1] = height + 1
      stop.transferLevel = gallery + lift
    }
  }
}
