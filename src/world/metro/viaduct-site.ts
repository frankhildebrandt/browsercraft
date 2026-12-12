import { HEIGHT, METRO_RIGHT_OF_WAY_GENERATOR_VERSION, type Vec3 } from '../grid'
import type { Terrain } from '../terrain'
import { Block } from '../block-ids'
import { trailKey, type TrailCell } from '../graded-trail'
import type { MetroCrossing, MetroLine, MetroStop } from './network'
import { stationFootprint, surfaceStationCell, SURFACE_PLATFORM_END, VIADUCT_PIER_ROWS, VIADUCT_PIER_SIDES, WIDE_METRO_PLATFORM_END, WIDE_METRO_TRACKS } from './network'
import { clearsMetroEntrances } from './station-access'
import { overlaps } from './surface-site'
import { throughTracks } from './surface-stations'
import { inStarterClearing } from './clearing'

const middle = WIDE_METRO_TRACKS / 2
const shortestRise = 3, longestRise = 20
const firstStep = WIDE_METRO_PLATFORM_END + 1

const prefabOn = (terrain: Terrain, area: MetroCrossing) => terrain.surfacePrefabs.some(prefab =>
  overlaps(area, [prefab.minX, prefab.minZ, prefab.maxX, prefab.maxZ], 2))

/** Include engineered walking decks, the station path from the pier and paved city streets at their built elevations. */
export function viaductWalkway(terrain: Terrain, dock: ReadonlyMap<number, TrailCell>, x: number, z: number) {
  const built = terrain.dockTrailAt(x, z)
  if (built !== undefined) return built
  const path = dock.get(trailKey(x, z))
  if (path) return path
  const surface = terrain.urban?.surface(x, z)
  if (surface === Block.Asphalt || surface === Block.Concrete || surface === Block.IvoryTile) {
    return { at: [x, terrain.surface(x, z), z], surface } as TrailCell
  }
}

/** Find a short stair from a level island platform down to a dry, traversable landing. */
export function viaductSite(terrain: Terrain, stops: readonly MetroStop[], line: MetroLine, stop: MetroStop,
  dock: ReadonlyMap<number, TrailCell>) {
  if (!stop.wide || !stop.oppositeRail || stop.hub || stop.transfer || stop.surface || !throughTracks(line, stop)) return
  const area = stationFootprint(stop)
  if (inStarterClearing(terrain, ...area)) return
  if (prefabOn(terrain, area) || terrain.dock.reserves(area[0], area[2], area[1], area[3])) return
  const clearWater = terrain.version >= METRO_RIGHT_OF_WAY_GENERATOR_VERSION
  let low = Infinity, high = -Infinity, pathClearance = -Infinity
  for (let u = -SURFACE_PLATFORM_END; u <= SURFACE_PLATFORM_END; u++) for (let v = -4; v <= WIDE_METRO_TRACKS + 4; v++) {
    const [x, , z] = surfaceStationCell(stop, u, 0, v)
    const ground = terrain.surface(x, z)
    if (clearWater && ground < terrain.waterlineAt(x, z)) return
    low = Math.min(low, ground)
    high = Math.max(high, ground)
    if (high - low > 26) return
    const trail = viaductWalkway(terrain, dock, x, z)
    if (trail === undefined) continue
    const pier = VIADUCT_PIER_ROWS.some(start => u === start || u === start + 1) &&
      VIADUCT_PIER_SIDES.some(start => v === start || v === start + 1)
    if (!trail || pier) return
    pathClearance = Math.max(pathClearance, trail.at[1] + 8)
  }
  const floorAt = (u: number, v: number) => {
    const [x, , z] = surfaceStationCell(stop, u, 0, v)
    return terrain.surface(x, z)
  }
  const ends = stop.trail ? [firstStep + (stop.trailApproach ?? 0)] :
    Array.from({ length: longestRise - shortestRise + 1 }, (_, i) => firstStep + shortestRise + i).flatMap(end => [end, -end])
  for (const end of ends) {
    const dir = Math.sign(end), rise = Math.abs(end) - firstStep
    if (rise < shortestRise || rise > longestRise || !throughTracks(line, stop, [end + 4 * dir])) continue
    const [x, , z] = surfaceStationCell(stop, end, 0, middle)
    const foot = stop.trail ? viaductWalkway(terrain, dock, x, z)?.at[1] : floorAt(end + dir, middle)
    if (foot === undefined || foot <= terrain.waterlineAt(x, z) || terrain.edgeDistance(x, z) < 6) continue
    const height = foot + rise
    if (height < Math.max(high + 2, pathClearance, stop.rail[1]) || height > Math.min(HEIGHT - 9, low + 28)) continue
    const entrance: Vec3 = [x + .5, foot + 1, z + .5]
    if (!clearsMetroEntrances(entrance, stops, stop) || prefabOn(terrain, [Math.min(x - 3, area[0]), Math.min(z - 3, area[1]),
      Math.max(x + 3, area[2]), Math.max(z + 3, area[3])])) continue
    let clear = true
    for (let u = firstStep; u <= Math.abs(end) + 1 && clear; u++) for (let v = middle - 2; v <= middle + 2; v++) {
      const [px, , pz] = surfaceStationCell(stop, u * dir, 0, v)
      const floor = Math.max(foot, height - (u - firstStep))
      const trail = viaductWalkway(terrain, dock, px, pz)
      const ground = floorAt(u * dir, v)
      if (inStarterClearing(terrain, px, pz) || terrain.dock.reserves(px - 1, px + 1, pz - 1, pz + 1) ||
        (trail !== undefined && (!trail || u < Math.abs(end) || trail.at[1] !== floor || trail.stair !== undefined || trail.work)) ||
        (clearWater && ground < terrain.waterlineAt(px, pz)) ||
        (u >= Math.abs(end) && ground <= terrain.waterlineAt(px, pz)) ||
        ground > floor + 1 || (u === Math.abs(end) + 1 && Math.abs(ground - foot) > 1)) clear = false
    }
    if (clear) return { area, height, entrance }
  }
}
