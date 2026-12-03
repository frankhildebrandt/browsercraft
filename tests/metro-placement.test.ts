import { expect, test, vi } from 'vitest'
import { GENERATOR_VERSION, type Vec3 } from '../src/world/grid'
import { terrainReader, walk } from './metro-walk'
import type { MetroNetwork } from '../src/world/metro/network'
import { Terrain } from '../src/world/terrain'
import { Block } from '../src/world/block-ids'
import { railAtSharedPlatform } from '../src/world/metro/shared-platform'
import { metroDoor } from '../src/game/metro-collisions'
import { bodyClear } from '../src/game/player'
import { metroTimetable } from '../src/world/metro/timetable'
import { metroWagons, surfaceStationCell, VIADUCT_PIER_ROWS, VIADUCT_PIER_SIDES } from '../src/world/metro/network'
import { viaductSite } from '../src/world/metro/viaduct-site'
import { openAir, railHeight } from '../src/world/metro/grades'

function dryLandCoverage(terrain: Terrain, network: MetroNetwork) {
  const step = Math.max(9, Math.floor(Math.min(terrain.width, terrain.depth) / 36))
  let served = 0, dry = 0
  for (let z = terrain.minZ + step; z < terrain.maxZ; z += step) {
    for (let x = terrain.minX + step; x < terrain.maxX; x += step) {
      if (terrain.surface(x, z) <= terrain.waterlineAt(x, z) + 1) continue
      dry++
      if (network.stops.some(({ entrance: [sx, , sz] }) => Math.hypot(sx - x, sz - z) <= terrain.width * .13)) served++
    }
  }
  return served / dry
}

test.each([
  ['Rosenholm~wild', 1536, 'tafelkrone'],
  ['Kreide~wild', 2048, 'kreidebruch'],
] as const)('corridors reach the unserved parts of %s', (seed, size, biome) => {
  const terrain = new Terrain(seed, GENERATOR_VERSION, size, 'wild', biome)
  const network = terrain.metro!.network
  expect(dryLandCoverage(terrain, network)).toBeGreaterThan(.70)
  expect(network.stops.filter(stop => !stop.hub && !stop.transfer && !stop.trail).length).toBeGreaterThan(2)
  expect(network.lines.some(line => line.kind === 'east-west')).toBe(true)
  for (const line of network.lines) {
    const outward = line.stops.filter(visit => !visit.returning)
    for (const [i, visit] of outward.slice(1).entries()) {
      const [x, , z] = network.stops[visit.id].rail
      const previous = network.stops[outward[i].id].rail
      expect(Math.hypot(previous[0] - x, previous[2] - z)).toBeGreaterThanOrEqual(140)
    }
  }
})

test('the dock path leads onto the outdoor train platform', () => {
  const terrain = new Terrain('Stadtbahn85~wild', GENERATOR_VERSION, 512, 'oval', 'urban')
  const { stops, dockPath } = terrain.metro!.network
  const dock = stops.find(stop => stop.hub)!
  expect(dock.surface).toBe(true)
  expect(stops.every(stop => stop.surface)).toBe(true)
  const [sx, sy, sz] = dock.dockAccess!
  const axis = dock.axis * 2
  const end = [...dock.entrance] as Vec3
  if (!dock.trail) end[axis] += Math.sign(end[axis] - dock.rail[axis])
  const index = dockPath!.findIndex(({ at: [x, y, z] }) => x + .5 === end[0] && z + .5 === end[2] && y + 1 === end[1])
  expect(index).toBeGreaterThan(0)
  const centerline = dockPath!.slice(0, index + 1).map(({ at: [x, y, z] }): Vec3 => [x + .5, y + 1, z + .5])
  const path: Vec3[] = [[sx + .5, sy + 1, sz + 1.5], ...centerline, dock.entrance, dock.platform]
  expect(walk(terrainReader(terrain), path)[1]).toBeCloseTo(dock.platform[1])
})

test('a mainland ring shares its platform edge with the east-west line', () => {
  const terrain = new Terrain('Kreide~wild', GENERATOR_VERSION, 6144, 'wild', 'kreidebruch')
  const { lines, stops } = terrain.metro!.network
  const partners = stops.filter(stop => stop.sharedPlatform)
  expect(partners.map(stop => lines[stop.line].kind).sort()).toEqual(['east-west', 'ring'])
  const [a, b] = partners
  expect(a.interchange).toBe(b.interchange)
  expect(a.rail[1]).toBe(b.rail[1])
  const doors = partners.map(stop => metroDoor({ position: railAtSharedPlatform(stop), yaw: stop.axis === 0 ? Math.PI / 2 : 0 }, stop, -2.14))
  expect(Math.hypot(doors[0][0] - doors[1][0], doors[0][2] - doors[1][2])).toBeLessThan(7)
  expect(walk(terrainReader(terrain), doors)[1]).toBeCloseTo(a.platform[1])
})

test.each(['Westpforte', 'Ostgarten'])('%s has an elevated platform with a public stair and open bays between piers', name => {
  const terrain = new Terrain('Rosenholm~wild', GENERATOR_VERSION, 1536, 'wild', 'tafelkrone')
  const stop = terrain.metro!.network.stops.find(s => s.viaduct && s.name === name)!
  expect(stop?.surface).toBe(true)
  expect(stop.platform[1] - stop.entrance[1]).toBeGreaterThanOrEqual(3)
  const axis = stop.axis * 2, outside = [...stop.entrance] as Vec3
  outside[axis] += Math.sign(stop.entrance[axis] - stop.platform[axis])
  const read = terrainReader(terrain)
  const line = terrain.metro!.network.lines[stop.line], table = metroTimetable(line)
  let after = 0
  for (const track of [stop.rail, stop.oppositeRail!]) {
    const arrival = table.arrival(0, stop.id, after)
    for (const wagon of metroWagons(line)) {
      const frame = table.frame(0, arrival + .1, wagon)
      const [x, y, z] = frame.position
      expect(openAir(line, Math.floor(x), Math.floor(z))).toBe(true)
      expect(railHeight(line, x - .5, z - .5)).toBeCloseTo(track[1])
      expect(y).toBeCloseTo(track[1])
      expect(bodyClear(metroDoor(frame, stop), read)).toBe(true)
    }
    after = arrival + 5
  }
  const path = [outside, stop.entrance, stop.platform]
  expect(walk(read, path)[1]).toBeCloseTo(stop.platform[1])
  expect(walk(read, path.reverse())[1]).toBeCloseTo(stop.entrance[1], 0)
  const bay = [...stop.platform] as Vec3
  bay[axis] += 6
  const [x, y, z] = bay.map(Math.floor)
  expect(read(x, y - 3, z)).toBe(Block.Air)
})

test('elevated bridge paths keep their deck height and stay clear of all platform footings', () => {
  const terrain = new Terrain('Rosenholm~wild', GENERATOR_VERSION, 1536, 'wild', 'tafelkrone')
  const { lines, stops } = terrain.metro!.network
  const existing = stops.find(stop => stop.viaduct)!
  const candidate = { ...existing, surface: undefined, viaduct: undefined }
  const peers = stops.map(stop => stop === existing ? candidate : stop)
  const check = () => viaductSite(terrain, peers, lines[candidate.line], candidate, new Map())
  expect(check()).toBeDefined()
  const natural = terrain.dockTrailAt.bind(terrain)
  const at = vi.spyOn(terrain, 'dockTrailAt')
  for (const u of VIADUCT_PIER_ROWS) for (const v of VIADUCT_PIER_SIDES) {
    const [x, , z] = surfaceStationCell(candidate, u + 1, 0, v + 1)
    at.mockImplementation((px, pz) => px === x && pz === z ? { at: [x, candidate.rail[1] - 12, z], work: 'deck' } :
      natural(px, pz))
    expect(check()).toBeUndefined()
  }
  const [x, , z] = surfaceStationCell(candidate, 6, 0, 8)
  at.mockImplementation((px, pz) => px === x && pz === z ? { at: [x, candidate.rail[1] + 30, z], work: 'suspension' } :
    natural(px, pz))
  expect(check()).toBeUndefined()
  at.mockRestore()
})
