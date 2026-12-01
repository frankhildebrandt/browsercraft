import { expect, test } from 'vitest'
import { Terrain } from '../src/world/terrain'
import { CABLEWAY_GENERATOR_VERSION } from '../src/world/grid'
import { CABLEWAY_ROPE_HEIGHT, cablePoint } from '../src/world/cableway/route'

test.each([
  ['alpen', 1024, 'Hochgrat~wild'],
  ['koenigsgipfel', 512, 'Neuland~wild'],
  ['tafelkrone', 1536, 'Rosenholm~wild'],
  ['reifgrat', 512, 'Reif~wild'],
] as const)('a cabin in %s reaches a dry summit on a suspended cable with feasible grades', (biome, size, seed) => {
  const terrain = new Terrain(seed, CABLEWAY_GENERATOR_VERSION, size, 'oval', biome)
  const [route] = terrain.cableways
  expect(route).toBeDefined()
  expect(route.mountain[1] - route.valley[1]).toBeGreaterThan(35)
  expect(terrain.surface(route.summit[0], route.summit[2])).toBe(route.summit[1])
  expect(route.approaches![1].at(-1)).toEqual(route.summit)
  for (const [i, station] of [route.valley, route.mountain].entries()) {
    expect(cablePoint(route, i)).toEqual([station[0], station[1] + CABLEWAY_ROPE_HEIGHT, station[2]])
  }
  for (let i = 1; i < route.nodes.length; i++) {
    const [x, y, z] = route.nodes[i], [px, py, pz] = route.nodes[i - 1]
    expect(Math.abs(y - py) / Math.hypot(x - px, z - pz)).toBeLessThanOrEqual(1.221)
  }
  const run = Math.hypot(route.valley[0] - route.mountain[0], route.valley[2] - route.mountain[2])
  for (let u = 6; u <= run - 6; u++) {
    const [x, y, z] = cablePoint(route, u / run)
    expect(y - CABLEWAY_ROPE_HEIGHT).toBeGreaterThan(terrain.surface(Math.floor(x), Math.floor(z)))
  }
})

test('different routes reach separate mountains and preserve the original summit blocks', () => {
  const terrain = new Terrain('Bergbogen~wild', CABLEWAY_GENERATOR_VERSION, 3072, 'archipelago', 'kreidebruch')
  const routes = terrain.cableways
  expect(routes.length).toBeGreaterThan(1)
  expect(new Set(routes.map(route => route.name)).size).toBe(routes.length)
  for (const route of routes) {
    const [x, y, z] = route.summit
    expect(terrain.surface(x, z)).toBe(y)
    for (const other of routes.slice(route.id + 1)) expect(Math.hypot(x - other.summit[0], z - other.summit[2])).toBeGreaterThan(100)
  }
})

test('lowland biomes and older islands keep their existing skyline', () => {
  expect(new Terrain('Flachland', CABLEWAY_GENERATOR_VERSION, 512, 'oval', 'hafermark').cableways).toEqual([])
  expect(new Terrain('Hochgrat~wild', CABLEWAY_GENERATOR_VERSION - 1, 1024, 'oval', 'alpen').cableways).toEqual([])
})
