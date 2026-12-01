import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { AREA, GENERATOR_VERSION, chunkOf, columnIndex, localOf, type Vec3 } from '../src/world/grid'
import { openAir, railHeight } from '../src/world/metro/grades'
import type { MetroLine, MetroStop } from '../src/world/metro/network'
import { stairCell } from '../src/world/metro/stairs'
import { metroTimetable } from '../src/world/metro/timetable'
import { MetroWorks } from '../src/world/metro/works'
import { PrefabColumn } from '../src/world/prefabs/prefab-column'
import { Terrain } from '../src/world/terrain'
import { terrainReader, walk, walkStairs } from './metro-walk'

function ridingDistances(line: MetroLine) {
  let total = 0, outdoors = 0
  for (const track of [line.track, line.reverse?.track ?? []]) for (let i = 1; i < track.length; i++) {
    const [x, z] = track[i - 1], [ex, ez] = track[i]
    const length = Math.abs(ex - x) + Math.abs(ez - z)
    for (let u = 0; u < length; u++) {
      if (openAir(line, x + Math.sign(ex - x) * u, z + Math.sign(ez - z) * u)) outdoors++
    }
    total += length
  }
  return { total, outdoors }
}

test('even on a compact island a short run has eight seconds of motion between door openings', () => {
  const [line] = new Terrain('suedsee:Kiesel', GENERATOR_VERSION, 256, 'wild').metro!.network.lines
  const table = metroTimetable(line)
  let time = table.arrival(0, line.stops[0].id, 0)
  for (const visit of line.stops.slice(1)) {
    const next = table.arrival(0, visit.id, time + 5)
    expect(next - time - 5).toBeGreaterThanOrEqual(8 - 1e-8)
    expect(table.frame(0, (time + 5 + next) / 2).stop).toBeUndefined()
    time = next
  }
})

test('a hillside stair tower has a continuous outer wall from the slope to the street, with walkable flights inside', () => {
  const stop: MetroStop = { axis: 0, side: 1, wide: true, enclosedStairs: true, id: 0, line: 0, hub: true,
    name: 'Felsentor', style: 0, rail: [.5, 12, .5], oppositeRail: [.5, 12, 16.5], platform: [.5, 13, 8.5],
    shaft: [7.5, 62, 6.5], entrance: [16.5, 62, 8.5] }
  const lines: MetroLine[] = [{ id: 0, name: 'U1', height: 12, style: 0, stops: [], track: [[-25, 0], [25, 0]] }]
  const works = new MetroWorks({ lines, stops: [stop] })
  const ground = (x: number) => x < 8 ? 24 : 61
  const columns = new Map<string, Uint16Array<ArrayBuffer>>()
  const read = (x: number, y: number, z: number) => {
    const cx = chunkOf(x), cz = chunkOf(z), key = [cx, cz].join(',')
    let data = columns.get(key)
    if (!data) {
      data = new Uint16Array(AREA * 76)
      const brush = new PrefabColumn(data, cx, cz)
      for (let px = brush.minX; px <= brush.maxX; px++) {
        brush.fill([px, 0, brush.minZ], [px, ground(px), brush.maxZ], Block.Stone)
      }
      works.stamp(brush, cx, cz, ground)
      columns.set(key, data)
    }
    return data[columnIndex(localOf(x), y, localOf(z))]
  }
  for (let u = -7; u <= 0; u++) for (const v of [-2, 6]) {
    const [x, , z] = stairCell(stop, u, 0, v)
    for (let y = ground(x) + 1; y < stop.entrance[1]; y++) {
      expect(read(x, y, z), `missing hillside wall at ${x},${y},${z}`).toBe(Block.GraniteAshlar)
    }
  }
  walkStairs(read, stop, false)
  walkStairs(read, stop, true)
})

test('an entirely outdoor train uses a supported bridge with a pedestrian crossing below the tracks', () => {
  const terrain = new Terrain('Auengleis10~wild', GENERATOR_VERSION, 512, 'oval', 'urban')
  const [line] = terrain.metro!.network.lines
  const { total, outdoors } = ridingDistances(line)
  expect(outdoors).toBe(total)
  const read = terrainReader(terrain), z = 8, x = 8
  const rail = Math.round(railHeight(line, x, z)), floor = terrain.surface(x, z) + 1
  const clearance = rail - 2 - floor
  expect(clearance).toBeGreaterThanOrEqual(5)
  expect(clearance).toBeLessThanOrEqual(10)
  expect(read(x, rail, z)).toBe(Block.MetroRailZ)
  for (let y = floor; y < rail - 2; y++) expect(read(x, y, z)).toBe(Block.Air)
  for (const support of [0, 16]) {
    const base = terrain.surface(x, support) + 1
    expect(read(x, base, support)).not.toBe(Block.Air)
    expect(read(x, base + 1, support)).not.toBe(Block.Air)
  }
  const crossing: Vec3[] = [[x - 3.5, floor, z + .5], [x + 4.5, floor, z + .5]]
  expect(walk(read, crossing)[1]).toBeCloseTo(floor)
})

test('outdoor runs and tunnels both contribute substantial riding distance on the Alpine archipelago', () => {
  const terrain = new Terrain('GB3Z4US~reich', GENERATOR_VERSION, 10000, 'archipelago', 'alpen')
  const distances = terrain.metro!.network.lines.map(ridingDistances)
  const total = distances.reduce((n, d) => n + d.total, 0)
  const share = distances.reduce((n, d) => n + d.outdoors, 0) / total
  expect(share).toBeGreaterThan(.25)
  expect(share).toBeLessThan(.80)
}, 60000)

test('a dedicated underground service keeps its entire circuit in tunnel', () => {
  const terrain = new Terrain('Wald1~reich', GENERATOR_VERSION, 1536, 'oval', 'urban')
  const [line] = terrain.metro!.network.lines
  expect(ridingDistances(line).outdoors).toBe(0)
  expect(terrain.metro!.network.stops.filter(s => s.line === line.id).every(s => !s.surface)).toBe(true)
})

test('both tracks of the chalk archipelago express cross the whole strait in daylight', () => {
  const terrain = new Terrain('Bergbogen~wild', GENERATOR_VERSION, 3072, 'archipelago', 'kreidebruch')
  const line = terrain.metro!.network.lines.find(l => l.kind === 'islands')!
  for (const [x, south, north] of [[438, -255, -585], [454, -241, -542]]) {
    expect(terrain.surface(x, south + 1)).toBeGreaterThanOrEqual(30)
    expect(terrain.surface(x, north - 1)).toBeGreaterThanOrEqual(30)
    for (let z = north; z <= south; z++) {
      expect(terrain.surface(x, z)).toBeLessThan(30)
      expect(openAir(line, x, z)).toBe(true)
      expect(railHeight(line, x, z) - terrain.waterlineAt(x, z)).toBeGreaterThanOrEqual(7)
    }
  }
})
