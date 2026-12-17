import type { Terrain } from '../terrain'
import { areaGap, CROSSING_SEPARATION, METRO_RAMP_RUN, railHeight } from './grades'
import { railMode } from './open-rail-mode'
import { METRO_COVERAGE_GENERATOR_VERSION, METRO_INTERCHANGE_GENERATOR_VERSION, METRO_RIGHT_OF_WAY_GENERATOR_VERSION } from '../grid'
import { clearsMetroEntrances } from './station-access'
import type { MetroCrossing, MetroLine, MetroStop } from './network'
import { stationFootprint } from './network'
import { inStarterClearing } from './clearing'

export function finishMetroRoutes(terrain: Terrain, lines: MetroLine[], stops: MetroStop[], seed: number) {
  if (Math.max(terrain.width, terrain.depth) < 1800) return
  for (const line of lines) {
    if (terrain.version >= METRO_COVERAGE_GENERATOR_VERSION && railMode(seed, line.id) === 'underground') continue
    if (line.kind !== 'north-south' && line.kind !== 'east-west') continue
    const segments = line.track.slice(1).map((to, i) => ({ from: line.track[i], to }))
      .sort((a, b) => Math.hypot(b.from[0] - b.to[0], b.from[1] - b.to[1]) - Math.hypot(a.from[0] - a.to[0], a.from[1] - a.to[1]))
    for (const { from, to } of segments) {
      const [x, z] = [Math.round((from[0] + to[0]) / 2), Math.round((from[1] + to[1]) / 2)]
      const axis = from[0] === to[0] ? 1 : 0
      const corridor = ([along, side]: [number, number]) => axis === 0 ? [x + along, z + side] as const : [x + side, z + along] as const
      const probes = [-24, -12, 0, 12, 24].flatMap(along => [-14, 0, 14].map(side => corridor([along, side])))
      const heights = probes.map(([px, pz]) => terrain.surface(px, pz))
      const height = Math.max(...heights) + 2
      const influence = (height - line.height) * 4 + 34
      if (Math.hypot(from[0] - to[0], from[1] - to[1]) < influence * 2 ||
        terrain.surface(x, z) <= terrain.waterlineAt(x, z) ||
        height - Math.min(...heights) > 32 || railHeight(line, x, z) < line.height ||
        stops.some(stop => Math.hypot(x - stop.rail[0], z - stop.rail[2]) <= influence)) continue
      const area: MetroCrossing = axis === 0 ? [x - 24, z - 14, x + 24, z + 14] : [x - 14, z - 24, x + 14, z + 24]
      if (terrain.version >= METRO_INTERCHANGE_GENERATOR_VERSION) {
        const run = (height - line.height + line.id * CROSSING_SEPARATION) * METRO_RAMP_RUN
        if (line.crossings?.some(crossing => areaGap(area, crossing) < run)) continue
        if (stops.some(stop => stop.line === line.id &&
          areaGap(area, stationFootprint(stop)) < (height - stop.rail[1]) * METRO_RAMP_RUN)) continue
      }
      line.surface = { area, height }
      break
    }
  }

  for (const stop of stops) {
    if (stop.transfer || stop.hub || stop.trail) continue
    const [x, , z] = stop.shaft.map(Math.floor)
    for (let run = 18; run <= 48; run++) {
      const u = 10 + run, y = stop.platform[1] + run
      const [ex, ez] = stop.axis === 0 ? [x + u, z + stop.side * 2] : [x + stop.side * 2, z + u]
      const [fx, fz] = stop.axis === 0 ? [ex + 1, ez] : [ex, ez + 1]
      if (terrain.edgeDistance(ex, ez) < 7 || terrain.surface(fx, fz) + 1 !== y ||
        y <= terrain.waterlineAt(fx, fz) + 2 || terrain.reservesDock(ex - 7, ex + 7, ez - 7, ez + 7)) continue
      if (terrain.version >= METRO_RIGHT_OF_WAY_GENERATOR_VERSION) {
        const [left, top, right, bottom] = stationFootprint({ ...stop, rail: [x, 0, z] }, 4, u + 2, -3, 7)
        if (terrain.dock.reserves(left, right, top, bottom) || inStarterClearing(terrain, left, top, right, bottom)) continue
      }
      if ([...terrain.nearbySurfacePrefabs(ex, ez, 8)].some(prefab => prefab.maxX >= ex - 6 && prefab.minX <= ex + 6 &&
        prefab.maxZ >= ez - 6 && prefab.minZ <= ez + 6)) continue
      // Keep the long passage in a dry strip between the two nearby tracks.
      if (terrain.version >= METRO_COVERAGE_GENERATOR_VERSION
        ? !clearsMetroEntrances([ex + .5, y, ez + .5], stops, stop)
        : stops.some(other => other !== stop && Math.hypot(ex - other.entrance[0], ez - other.entrance[2]) < 30)) continue
      stop.straightStairs = true
      stop.entrance = [ex + .5, y, ez + .5]
      break
    }
  }
}
