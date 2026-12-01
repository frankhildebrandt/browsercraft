import { expect, test } from 'vitest'
import { GENERATOR_VERSION } from '../src/world/grid'
import { railHeight } from '../src/world/metro/grades'
import { surfaceStationCell, WIDE_METRO_PLATFORM_END, WIDE_METRO_TRACKS } from '../src/world/metro/network'
import { Terrain } from '../src/world/terrain'
import { terrainReader, walkStairs } from './metro-walk'

test('shallow covered platforms have level rails and shorter, walkable stairs on the plateau', () => {
  const terrain = new Terrain('Rosenholm~wild', GENERATOR_VERSION, 1536, 'wild', 'tafelkrone')
  const { lines, stops } = terrain.metro!.network
  const read = terrainReader(terrain)
  const covered = stops.filter(stop => !stop.surface && !stop.transfer && stop.rail[1] > lines[stop.line].height)
  expect(covered.length).toBeGreaterThanOrEqual(4)
  for (const stop of stops) {
    for (const along of [-WIDE_METRO_PLATFORM_END, 0, WIDE_METRO_PLATFORM_END]) {
      for (const across of [0, WIDE_METRO_TRACKS]) {
        const [x, y, z] = surfaceStationCell(stop, along, stop.rail[1], across)
        expect(railHeight(lines[stop.line], x, z), stop.name).toBe(y)
        if (covered.includes(stop)) expect(terrain.surface(x, z)).toBeGreaterThanOrEqual(y + 8)
      }
    }
  }
  for (const stop of covered) {
    expect(stop.entrance[1]).toBeGreaterThan(stop.platform[1])
    walkStairs(read, stop, false)
    walkStairs(read, stop, true)
  }
}, 30000)
