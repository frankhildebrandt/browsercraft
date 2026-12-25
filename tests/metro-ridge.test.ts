import { expect, test } from 'vitest'
import { isSolid } from '../src/blocks/catalog'
import { Block } from '../src/world/block-ids'
import { GENERATOR_VERSION } from '../src/world/grid'
import { openAir, railHeight } from '../src/world/metro/grades'
import { metroTimetable } from '../src/world/metro/timetable'
import { Terrain } from '../src/world/terrain'
import { terrainReader, walk } from './metro-walk'

test('the archipelago train crosses a ridge in a straight tunnel and serves the valley beyond its second portal', () => {
  const terrain = new Terrain('Bergbogen~wild', GENERATOR_VERSION, 3072, 'archipelago', 'kreidebruch')
  const { lines, stops } = terrain.metro!.network
  const line = lines.find(service => service.kind === 'islands')!
  const tunnel = line.ridgeTunnel!
  expect(tunnel).toBeDefined()
  const [west, north, east, south] = tunnel.area
  const outbound = line.stops.filter(visit => !visit.returning)
  const index = outbound.findIndex(visit => stops[visit.id].rail[0] > east)
  const start = outbound[index - 1], finish = outbound[index]
  const a = stops[start.id], b = stops[finish.id]
  expect(a.surface && b.surface).toBe(true)
  expect(a.rail[0]).toBeLessThan(west)
  expect(b.rail[0]).toBeGreaterThan(east)
  expect(line.track.slice(start.point, finish.point + 1)).toEqual([
    a.rail.filter((_, i) => i !== 1).map(Math.floor), b.rail.filter((_, i) => i !== 1).map(Math.floor),
  ])
  const read = terrainReader(terrain)
  for (const rail of [a.rail, a.oppositeRail!]) {
    const z = Math.floor(rail[2])
    expect(z).toBeGreaterThanOrEqual(north)
    expect(z).toBeLessThanOrEqual(south)
    let before = 0, after = 0
    for (let x = Math.floor(a.rail[0]); x <= b.rail[0]; x++) {
      if (x < west) before += Number(openAir(line, x, z))
      else if (x > east) after += Number(openAir(line, x, z))
      else {
        expect(openAir(line, x, z)).toBe(false)
        expect(terrain.surface(x, z) - railHeight(line, x, z)).toBeGreaterThanOrEqual(8)
      }
    }
    expect(before).toBeGreaterThan(20)
    expect(after).toBeGreaterThan(20)
    const x = Math.floor((west + east) / 2), y = Math.round(railHeight(line, x, z))
    expect(read(x, y, z)).toBe(Block.MetroRailX)
    expect(read(x, y + 3, z)).toBe(Block.Air)
    expect(isSolid(read(x, y + 5, z))).toBe(true)
  }
  const timetable = metroTimetable(line), arrival = timetable.arrival(0, b.id, 0)
  expect(timetable.frame(0, arrival + .1).position).toEqual(b.rail)
  expect(walk(read, [b.platform, b.entrance])[1]).toBeCloseTo(b.entrance[1])
})
