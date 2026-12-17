import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { chunkOf, GENERATOR_VERSION, localOf, SIZE } from '../src/world/grid'
import { openAir, railHeight } from '../src/world/metro/grades'
import { Terrain } from '../src/world/terrain'
import { stationFootprint } from '../src/world/metro/network'
import { wetTunnelCeiling } from '../src/world/metro/water-clearance'
import { platformSteps, terrainReader, walk } from './metro-walk'

test('a submerged interchange keeps both platforms, the stair and all doors below the seabed', () => {
  const island = new Terrain('Wechsel 186~wild', GENERATOR_VERSION, 5120, 'archipelago', 'birkenhain')
  const { lines, stops } = island.metro!.network
  const read = terrainReader(island)
  let submerged = 0
  for (const stop of stops.filter(s => s.transfer)) {
    const area = stationFootprint(stop, -18, 18, -5, 21)
    const limit = wetTunnelCeiling(island, area)
    if (!Number.isFinite(limit)) continue
    submerged++
    expect(stop.rail[1], stop.name).toBeLessThanOrEqual(limit)
    const line = lines[stop.line]
    for (const rail of [stop.rail, stop.oppositeRail!]) for (let u = -12; u <= 12; u++) {
      const x = Math.floor(rail[0]) + (stop.axis ? 0 : u), z = Math.floor(rail[2]) + (stop.axis ? u : 0)
      expect(railHeight(line, x, z)).toBe(rail[1])
      expect(read(x, rail[1], z)).toBe(stop.axis ? Block.MetroRailZ : Block.MetroRailX)
    }
    const [x, , z] = stop.platform.map(Math.floor)
    const bed = island.surface(x, z)
    if (bed < 0) {
      const cx = chunkOf(x), cz = chunkOf(z)
      const reloaded = island.underwaterFloors(cx, cz, island.generateColumn(cx, cz).data)
      expect(reloaded?.[localOf(x) + SIZE * localOf(z)]).toBe(bed)
    }
    for (let y = bed + 1; y <= island.waterlineAt(x, z); y++) expect(read(x, y, z)).toBe(Block.Water)
  }
  expect(submerged).toBeGreaterThanOrEqual(2)
}, 30000)

test('the archipelago chooses a crossing with room for both lines above bedrock', () => {
  const island = new Terrain('Wechsel 228~reich', GENERATOR_VERSION, 3072, 'archipelago', 'sumpf')
  const { lines, stops } = island.metro!.network
  expect(lines).toHaveLength(3)
  expect(stops.some(s => s.line === 2 && s.transfer)).toBe(true)
  for (const stop of stops.filter(s => s.transfer)) {
    const rock = wetTunnelCeiling(island, stationFootprint(stop, -18, 18, -5, 21))
    expect(stop.rail[1], stop.name).toBeLessThanOrEqual(rock)
  }
}, 30000)

test('the approach to an interchange stays below the other line across all four rail crossings', () => {
  const island = new Terrain('Wechsel 145~wild', GENERATOR_VERSION, 2560, 'oval', 'temperate')
  const [upper, lower] = island.metro!.network.lines
  for (const x of [-29, -13]) for (const z of [-5, 11]) {
    expect(railHeight(upper, x, z) - railHeight(lower, x, z)).toBeGreaterThanOrEqual(10)
  }
}, 30000)

test('a three-line interchange leaves room for the bottom track under a coastal approach', () => {
  const island = new Terrain('Wechsel 276~reich', GENERATOR_VERSION, 5120, 'wild', 'urban')
  const [upper, , lower] = island.metro!.network.lines
  for (const x of [-144, -128]) for (const z of [33, 49]) {
    expect(railHeight(upper, x, z) - railHeight(lower, x, z)).toBeGreaterThanOrEqual(10)
  }
}, 30000)

test('a set-back stair stays connected when the upper line dives below a nearby inlet', () => {
  const { lines, stops } = new Terrain('Wechsel 598~wild', GENERATOR_VERSION, 3072, 'wild', 'gipsduenen').metro!.network
  const upper = stops.find(s => s.platformStair !== undefined && s.line === 0 && s.platform[2] < -700)!
  const lower = stops[upper.platformStair!]
  for (const x of [-6, 10]) for (const z of [-703, -687]) {
    expect(railHeight(lines[0], x, z) - railHeight(lines[2], x, z)).toBeGreaterThanOrEqual(10)
  }
  expect(upper.platform[1] - lower.platform[1]).toBe(28)
})

test('a descending bend above the lower station leaves room for the train and the connecting stair', () => {
  const island = new Terrain('wueste:Station diamond~reich', GENERATOR_VERSION, 5120, 'diamond', 'wueste', 3072)
  const { lines, stops } = island.metro!.network
  for (const [x, z] of [[-232, -250], [-232, -234], [-216, -234]]) {
    expect(railHeight(lines[1], x, z) - railHeight(lines[2], x, z)).toBeGreaterThanOrEqual(10)
  }
  const lower = stops.find(s => s.line === 2 && s.platform[0] === -223.5)!
  const upper = stops[lower.platformStair!]
  const landing = walk(terrainReader(island), platformSteps(upper, lower))
  expect(landing[1]).toBeCloseTo(lower.platform[1], 1)
}, 30000)

test('the archipelago keeps the water column clear above a sea tunnel', () => {
  const terrain = new Terrain('Hochsee~reich', GENERATOR_VERSION, 2560, 'archipelago', 'suedsee')
  const x = 39, z = -496, bed = terrain.surface(x, z), sea = terrain.waterlineAt(x, z)
  const read = terrainReader(terrain)
  expect(bed).toBeLessThan(sea)
  for (let y = bed + 1; y <= sea; y++) expect(read(x, y, z)).toBe(Block.Water)
}, 30000)

test('open water along the Alpine metro has either rock over the tunnel or clearance below the viaduct', () => {
  const terrain = new Terrain('P7XMYG5~reich', GENERATOR_VERSION, 6144, 'diamond', 'alpen', 7680)
  let crossings = 0
  for (const line of terrain.metro!.network.lines) for (const track of [line.track, line.reverse?.track ?? []]) {
    for (let i = 1; i < track.length; i++) {
      const [x, z] = track[i - 1], [endX, endZ] = track[i]
      const steps = Math.abs(endX - x) + Math.abs(endZ - z)
      for (let step = 0; step < steps; step++) {
        const px = x + step * Math.sign(endX - x), pz = z + step * Math.sign(endZ - z)
        const bed = terrain.surface(px, pz), sea = terrain.waterlineAt(px, pz)
        if (bed >= sea) continue
        crossings++
        const rail = railHeight(line, px, pz)
        if (openAir(line, px, pz)) expect(rail, `viaduct at ${px}, ${pz}`).toBeGreaterThanOrEqual(sea + 7)
        else expect(rail, `tunnel at ${px}, ${pz}`).toBeLessThanOrEqual(bed - 8)
      }
    }
  }
  expect(crossings).toBeGreaterThan(0)
}, 30000)
