import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { METRO_CLEARING_GENERATOR_VERSION, OCEAN_LINER_GENERATOR_VERSION } from '../src/world/grid'
import { METRO_RAMP_RUN, openAir, railHeight } from '../src/world/metro/grades'
import { Terrain } from '../src/world/terrain'
import { terrainReader, walkStairs } from './metro-walk'

test.each([
  ['temperate:Kohlengrund', 512, 'oval'],
  ['mediterran:Lotsenholm', 256, 'wild'],
  ['ebenholzdschungel:Revier', undefined, undefined],
  ['aschelande:Revier', undefined, undefined],
] as const)('the metro leaves the full starter deposits and standing room intact on %s', (seed, width, shape) => {
  const terrain = new Terrain(seed, METRO_CLEARING_GENERATOR_VERSION, width, shape)
  const read = terrainReader(terrain)
  expect(terrain.metro!.network.stops.length).toBeGreaterThanOrEqual(2)
  for (const y of [1, 2]) expect(read(0, terrain.surface(0, 0) + y, 0)).toBe(Block.Air)
  for (const x of [3, 4]) for (const z of [2, 3]) {
    expect(read(x, terrain.surface(x, z) - 5, z)).toBe(Block.Ore)
  }
  for (const x of [-6, -5, -4]) for (const z of [3, 4, 5]) for (const depth of [2, 3]) {
    expect(read(x, terrain.surface(x, z) - depth, z)).toBe(Block.BrownCoal)
  }
})

test('Kohlengrund keeps both approaches continuous after lowering the tunnel and its platform', () => {
  const seed = 'temperate:Kohlengrund'
  const terrain = new Terrain(seed, METRO_CLEARING_GENERATOR_VERSION, 512, 'oval')
  const { lines: [line], stops } = terrain.metro!.network
  const read = terrainReader(terrain)
  for (const stop of stops) for (const [x, y, z] of [stop.rail, stop.oppositeRail!]) {
    expect(railHeight(line, Math.floor(x), Math.floor(z))).toBe(y)
  }
  const ends = stops.map(stop => Math.floor(stop.rail[2]))
  for (const rail of [stops[0].rail, stops[0].oppositeRail!]) {
    const x = Math.floor(rail[0])
    let previous = railHeight(line, x, Math.min(...ends))
    for (let z = Math.min(...ends) + 1; z <= Math.max(...ends); z++) {
      const height = railHeight(line, x, z)
      expect(Math.abs(height - previous)).toBeLessThanOrEqual(1 / METRO_RAMP_RUN + 1e-6)
      if (Math.abs(z) <= 7) expect(read(x, Math.round(height), z)).toBe(Block.MetroRailZ)
      previous = height
    }
  }
  expect(openAir(line, -4, 4)).toBe(false)
  const old = new Terrain(seed, OCEAN_LINER_GENERATOR_VERSION, 512, 'oval')
  expect(openAir(old.metro!.network.lines[0], -4, 4)).toBe(true)
})

test('the Birkenhain viaduct spans the starting ground without a pier in the clearing', () => {
  const terrain = new Terrain('birkenhain:Sommer', METRO_CLEARING_GENERATOR_VERSION)
  const [line] = terrain.metro!.network.lines
  const read = terrainReader(terrain)
  const z = -3, height = Math.round(railHeight(line, 0, z))
  expect(openAir(line, 0, z)).toBe(true)
  expect(read(0, height, z)).toBe(Block.MetroRailX)
  // Adjacent sections of the two-block-thick deck overlap by two blocks on each side of a grade change.
  const underside = Math.min(...[-2, -1, 0, 1, 2].map(x => Math.round(railHeight(line, x, z)))) - 2
  const surface = terrain.surface(0, z)
  expect(underside - surface).toBeGreaterThanOrEqual(5)
  for (let y = surface + 1; y < underside; y++) expect(read(0, y, z)).toBe(Block.Air)
})

test('Südufer keeps its stairs and both tracks when the next crossing needs a tunnel', () => {
  const terrain = new Terrain('aschelande:Revier', METRO_CLEARING_GENERATOR_VERSION)
  const { lines, stops } = terrain.metro!.network
  const stop = stops.find(stop => stop.name === 'Südufer')!
  expect(stop.surface).toBeFalsy()
  const line = lines[stop.line], read = terrainReader(terrain)
  for (const [x, y, z] of [stop.rail, stop.oppositeRail!]) {
    const px = Math.floor(x)
    let previous = y
    for (let pz = Math.floor(z); pz <= 280; pz++) {
      const height = railHeight(line, px, pz)
      expect(Math.abs(height - previous)).toBeLessThanOrEqual(1 / METRO_RAMP_RUN + 1e-6)
      expect(read(px, Math.round(height), pz)).toBe(Block.MetroRailZ)
      previous = height
    }
  }
  walkStairs(read, stop, false)
  walkStairs(read, stop, true)
})
