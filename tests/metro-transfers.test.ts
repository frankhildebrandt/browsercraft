import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { AREA, GENERATOR_VERSION, chunkOf, columnIndex, localOf, type Vec3 } from '../src/world/grid'
import type { MetroLine, MetroStop } from '../src/world/metro/network'
import { sharedPlatformAccess } from '../src/world/metro/shared-platform'
import { metroTimetable } from '../src/world/metro/timetable'
import { railHeight } from '../src/world/metro/grades'
import { consolidateMetroEntrances } from '../src/world/metro/station-access'
import { metroStairs, metroTransferLevel, stairCell } from '../src/world/metro/stairs'
import { MetroWorks } from '../src/world/metro/works'
import { PrefabColumn } from '../src/world/prefabs/prefab-column'
import { Terrain } from '../src/world/terrain'
import { platformSteps, terrainReader, walk, walkable, walkStairs } from './metro-walk'

function platform(id: number, x: number, z: number, height = 12): MetroStop {
  const rail: Vec3 = [x + .5, height, z + .5]
  return { id, line: id, name: 'Westtor', axis: 0, side: 1, style: 0, hub: false, wide: true, enclosedStairs: true,
    transfer: true, interchange: 0, rail, oppositeRail: [rail[0], height, rail[2] + 16],
    platform: [rail[0], height + 1, rail[2] + 8], shaft: [rail[0] + 7, 51, rail[2] + 6],
    entrance: [rail[0] + 16, 51, rail[2] + 8] }
}

function stationReader(stops: MetroStop[]) {
  const lines = stops.map(({ line, rail, style }): MetroLine => {
    const [x, y, z] = rail.map(Math.floor)
    return { id: line, name: 'U' + (line + 1), height: y, style, stops: [], threeWagons: true,
      track: [[x - 90, z], [x + 90, z], [x + 90, z + 16], [x - 90, z + 16], [x - 90, z]] }
  })
  const works = new MetroWorks(consolidateMetroEntrances({ lines, stops }))
  const columns = new Map<string, Uint16Array>()
  return (x: number, y: number, z: number) => {
    const cx = chunkOf(x), cz = chunkOf(z), key = [cx, cz].join(',')
    let data = columns.get(key)
    if (!data) {
      columns.set(key, data = new Uint16Array(AREA * 72))
      data.fill(Block.Stone, 0, AREA * 51)
      works.stamp(new PrefabColumn(data, cx, cz), cx, cz)
    }
    return data[columnIndex(localOf(x), y, localOf(z))] ?? Block.Stone
  }
}

test('all four tracks and the direct transfer island reach one street entrance without crossing rails', () => {
  const main = platform(0, 0, 0), branch = platform(1, 0, 26)
  main.sharedPlatform = 'returning'
  branch.sharedPlatform = 'primary'
  main.hub = true
  const oldEntrance = branch.entrance
  const read = stationReader([main, branch])
  expect(branch.sharedEntrance).toBe(main.id)
  expect(branch.entrance).toEqual(main.entrance)
  expect(read(Math.floor(oldEntrance[0]), oldEntrance[1] + 3, Math.floor(oldEntrance[2]))).toBe(Block.Air)

  const access = sharedPlatformAccess(main, branch)
  const level = metroTransferLevel(main)
  const hallway = walkable(read, access.port, level)
  for (const stop of [main, branch]) {
    const { port, bottom: [x, y, z] } = metroStairs(stop)
    expect(hallway.has(port!.join(','))).toBe(true)
    walkStairs(read, stop, false)
    walkStairs(read, stop, true)
    const [rx, , rz] = stop.rail.map(Math.floor)
    const island = walkable(read, [x, z], y)
    for (const edge of [2, 14]) for (const along of [-7, 0, 7]) {
      expect(island.has([rx + along, rz + edge].join(','))).toBe(true)
    }
  }
  const door: Vec3 = [7.5, 13, 18.5]
  const islandEdge: Vec3 = [-8.5, 13, 21.5]
  const landing: Vec3 = [access.port[0] + .5, level, access.port[1] + .5]
  expect(walk(read, [door, islandEdge, landing])[1]).toBeCloseTo(level)
  expect(walk(read, [landing, islandEdge, door])[1]).toBeCloseTo(door[1])
})

test.each([40, 100])('a %i-block passage joins different platform levels and keeps only distinct exits', separation => {
  const main = platform(0, 0, 0), lower = platform(1, 0, separation, 3)
  const read = stationReader([main, lower])
  expect(lower.sharedEntrance).toBe(separation < 64 ? main.id : undefined)
  const first = metroStairs(main).port!, second = metroStairs(lower).port!
  expect(walkable(read, first, metroTransferLevel(main)).has(second.join(','))).toBe(true)
  for (const stop of [main, lower]) {
    walkStairs(read, stop, false)
    walkStairs(read, stop, true)
  }
})

test.each([
  ['GB3Z4US~reich', 10000, 'archipelago', 'alpen'],
  ['urban:Kiesel', 10000, 'wild', 'urban'],
  ['Rosenholm~wild', 1536, 'wild', 'tafelkrone'],
] as const)('every advertised interchange in %s joins the actual stair landings', (seed, size, shape, biome) => {
  const terrain = new Terrain(seed, GENERATOR_VERSION, size, shape, biome)
  const read = terrainReader(terrain), { stops, lines } = terrain.metro!.network
  const entrances = stops.filter(stop => stop.sharedEntrance === undefined)
  for (const [i, stop] of entrances.entries()) for (const other of entrances.slice(i + 1)) {
    expect(Math.hypot(stop.entrance[0] - other.entrance[0], stop.entrance[2] - other.entrance[2])).toBeGreaterThanOrEqual(64)
  }
  const transfers = stops.filter(stop => stop.transfer)
  expect(transfers.length).toBeGreaterThan(0)
  if (biome === 'tafelkrone') expect(transfers.every(stop => (stop.transferLevel ?? 0) > 24)).toBe(true)
  for (const stop of transfers.filter(s => s.platformStair !== undefined)) {
    const peer = stops[stop.platformStair!]
    expect(peer.interchange).toBe(stop.interchange)
    expect(peer.platformStair).toBe(stop.id)
    const steps = stop.platform[1] > peer.platform[1] ? platformSteps(stop, peer) : platformSteps(peer, stop).reverse()
    expect(walk(read, steps)[1]).toBeCloseTo(peer.platform[1], 0)
    if (stop.sharedEntrance === undefined) {
      walkStairs(read, stop, false)
      walkStairs(read, stop, true)
    }
  }
  for (const stop of transfers.filter(s => s.platformStair === undefined)) {
    const level = metroTransferLevel(stop), { port, rows } = metroStairs(stop)
    const hallway = walkable(read, port!, level)
    const landing = rows.find(row => row.y + 1 === level && row.low === -1 && row.high === 5)!
    const [x, , z] = stairCell(stop, landing.u, level, 2)
    expect(hallway.has([x, z].join(',')), stop.name).toBe(true)
    for (const peer of transfers.filter(other => other !== stop && other.interchange === stop.interchange)) {
      expect(metroTransferLevel(peer)).toBe(level)
      expect(hallway.has(metroStairs(peer).port!.join(',')), stop.name).toBe(true)
      if (stop.sharedPlatform && peer.sharedPlatform) {
        expect(hallway.has(sharedPlatformAccess(stop, peer).port.join(',')), stop.name).toBe(true)
      }
    }
    walkStairs(read, stop, false)
    walkStairs(read, stop, true)
    if (stop.transferLevel !== undefined) {
      const line = lines[stop.line], table = metroTimetable(line)
      const boardAt = table.arrival(0, stop.id, 0) + .1
      const returnCar = line.reverse ? table.cars - 1 : 0
      const backAt = table.arrival(returnCar, stop.id, line.reverse ? 0 : boardAt + 5) + .1
      const directions = [[0, boardAt], [returnCar, backAt]] as const
      expect(directions.map(([car, time]) => Boolean(table.frame(car, time).returning)).sort()).toEqual([false, true])
      for (const [car, time] of directions) {
        const service = table.frame(car, time)
        const rail = service.returning ? stop.oppositeRail! : stop.rail
        expect(service.position).toEqual(rail)
        const running = table.frame(car, time + 5)
        expect(running.stop).toBeUndefined()
        const [x, y, z] = running.position.map(Math.floor)
        expect(railHeight(line, x, z)).toBe(y)
        expect(read(x, y, z)).toBe(stop.axis === 0 ? Block.MetroRailX : Block.MetroRailZ)
      }
    }
  }
}, 30000)
