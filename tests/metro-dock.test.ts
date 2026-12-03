import { expect, test } from 'vitest'
import { GENERATOR_VERSION } from '../src/world/grid'
import { trackBounds } from '../src/world/metro/grades'
import { Terrain } from '../src/world/terrain'

test('the metro skirts the Kleekap harbor and connects to it on foot', () => {
  const terrain = new Terrain('P7XMYG5~reich', GENERATOR_VERSION, 6144, 'diamond', 'alpen', 7680)
  const { lines, stops, dockPath } = terrain.metro!.network
  expect(lines.map(line => line.kind)).toEqual(['north-south', 'east-west', 'ring'])
  expect(stops.some(stop => stop.hub && stop.dockAccess !== undefined)).toBe(true)
  expect(dockPath?.[0].at).toEqual([terrain.dock.trailHead[0], terrain.dock.trailHead[1], terrain.dock.trailHead[2] - 1])
  const harborTracks = lines.flatMap(trackBounds).filter(([x, z, nx, nz]) =>
    terrain.dock.reserves(x - 5, nx + 5, z - 5, nz + 5))
  expect(harborTracks).toEqual([])
}, 30000)

test('a compact harbor reroutes the return loop and keeps its service', () => {
  const terrain = new Terrain('Boot 5', GENERATOR_VERSION, 256, 'wild', 'temperate')
  const { lines, stops } = terrain.metro!.network
  expect(lines).toHaveLength(1)
  expect(stops).toHaveLength(2)
  expect(stops.some(stop => stop.hub && stop.dockAccess !== undefined)).toBe(true)
  expect(trackBounds(lines[0]).every(([x, z, nx, nz]) =>
    !terrain.dock.reserves(x - 5, nx + 5, z - 5, nz + 5))).toBe(true)
})
