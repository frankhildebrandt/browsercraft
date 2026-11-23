import { createHash } from 'node:crypto'
import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { viewRange } from '../src/render/view-range'
import { Block } from '../src/world/block-ids'
import { islandBiome } from '../src/world/biomes'
import { ALPINE_HORNS_GENERATOR_VERSION, ALPINE_RANGES_GENERATOR_VERSION, GENERATOR_VERSION, HEIGHT, REGIONAL_SITE_GENERATOR_VERSION, chunkOf, columnIndex, localOf } from '../src/world/grid'
import { IslandShape } from '../src/world/island-shape'
import { mountainSpine } from '../src/world/mountain-spine'
import { seedHash } from '../src/world/noise'
import { Terrain } from '../src/world/terrain'

test.each(['wild', 'atoll', 'elbow', 'archipelago'] as const)('the alpine crest stays connected above the foothills on %s', shape => {
  const seed = 'alpen:Hochgrat'
  const outline = new IslandShape(seedHash(seed), 1024, shape)
  const terrain = new Terrain(seed, ALPINE_HORNS_GENERATOR_VERSION, 1024, shape, 'alpen')
  const path = mountainSpine(outline, outline.point(-.38, -.32), 50)
  expect(path.length).toBeGreaterThan(2)
  for (const [i, start] of path.slice(0, -1).entries()) {
    const end = path[i + 1]
    for (let n = 0; n <= 10; n++) {
      const x = Math.round(start[0] + (end[0] - start[0]) * n / 10)
      const z = Math.round(start[1] + (end[1] - start[1]) * n / 10)
      expect(terrain.surface(x, z)).toBeGreaterThan(105)
    }
  }
  expect(terrain.surface(0, 0)).toBeLessThan(75)
})

test.each([['koenigsgipfel', Block.Snow], ['kreidebruch', Block.Chalk], ['tafelkrone', Block.Sandstone]] as const)(
  '%s generates its exposed rock and a pronounced rise', (biome, rock) => {
    const seed = `${biome}:Neuland`
    const terrain = new Terrain(seed, GENERATOR_VERSION, 512, 'wild')
    expect(islandBiome(seed, GENERATOR_VERSION)).toBe(biome)
    let peak = 0, step = 0
    const materials = new Set<number>()
    for (let z = -250; z < 250; z += 4) for (let x = -250; x < 250; x += 4) {
      const [height, block] = terrain.sampleSurface(x, z)
      if (height < 55) continue
      peak = Math.max(peak, height)
      step = Math.max(step, height - terrain.surface(x + 4, z), height - terrain.surface(x, z + 4))
      materials.add(block)
    }
    expect(peak).toBeGreaterThan(120)
    expect(step).toBeGreaterThan(25)
    expect(materials).toContain(rock)
    expect(terrain.generate(0, 0).length).toBeGreaterThan(0)
  })

test('a summit view includes downward distance while fog and underwater optics still cap it', () => {
  const ground = viewRange(38, 104, 0, undefined, 256)
  const high = viewRange(38, 104, 0, undefined, 256, 850)
  expect(high.near).toBeGreaterThan(850)
  expect(high.near).toBeGreaterThan(ground.near)
  expect(viewRange(38, 104, 0, undefined, undefined, 850).clip).toBeGreaterThan(850)
  const fog = viewRange(38, 104, .85, undefined, 256, 850)
  expect(fog.far).toBeGreaterThan(100)
  expect(fog.far).toBeLessThan(high.far / 4)
  expect(viewRange(38, 104, 0, 9, 256, 850)).toEqual(viewRange(38, 104, 0, 9, 256))
})

test.each([
  ['alpen', 10000, 6144, 'oval', 'Hochgrat', 750],
  ['koenigsgipfel', 512, 512, 'wild', 'Neuland', 170],
  ['kreidebruch', 2048, 1024, 'elbow', 'Schneepass', 175],
  ['tafelkrone', 1024, 1024, 'atoll', 'Hochgrat', 260],
] as const)('a dry and climbable shoulder reaches the high ground in %s', (biome, width, depth, shape, seed, height) => {
  const terrain = new Terrain(`${biome}:${seed}`, ALPINE_RANGES_GENERATOR_VERSION, width, shape, biome, depth)
  const route = terrain.mountainAscents.reduce((best, ascent) => ascent.summit > best.summit ? ascent : best)
  expect(route.summit).toBeGreaterThan(height)
  expect(route.summit).toBeLessThanOrEqual(HEIGHT - 64)
  expect(route.summit - route.foot).toBeGreaterThan(85)

  let steepest = 0, flooded = false
  for (const [index, [x, z]] of route.points.slice(0, -1).entries()) {
    const [endX, endZ] = route.points[index + 1]
    const dx = endX - x, dz = endZ - z
    const count = Math.ceil(Math.hypot(dx, dz) * 2)
    for (let step = 0; step <= count; step++) {
      const bx = Math.round(x + dx * step / count), bz = Math.round(z + dz * step / count)
      const y = terrain.surface(bx, bz)
      flooded ||= y <= terrain.waterlineAt(bx, bz)
      for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        steepest = Math.max(steepest, Math.abs(y - terrain.surface(bx + ox, bz + oz)))
      }
    }
  }
  expect(steepest).toBeLessThanOrEqual(2)
  expect(flooded).toBe(false)
  for (const point of [route.points[0], route.points[4], route.points.at(-1)!]) {
    const [x, z] = point.map(Math.round)
    const y = terrain.surface(x, z)
    const data = terrain.generate(chunkOf(x), chunkOf(z))
    expect(blocks[data[columnIndex(localOf(x), y, localOf(z))]]?.solid).toBe(true)
    for (const offset of [1, 2]) expect(blocks[data[columnIndex(localOf(x), y + offset, localOf(z))]]?.solid).toBe(false)
  }
})

test('a compact alpine island uses lower terrain when there is no room for a long uphill shoulder', () => {
  const terrain = new Terrain('alpen:Felspfad', ALPINE_HORNS_GENERATOR_VERSION, 256, 'wild', 'alpen')
  expect(terrain.mountainAscents).toHaveLength(0)
  let highest = 0
  for (let x = terrain.minX; x <= terrain.maxX; x += 2) for (let z = terrain.minZ; z <= terrain.maxZ; z += 2) {
    highest = Math.max(highest, terrain.surface(x, z))
  }
  expect(highest).toBeGreaterThan(110)
  expect(highest).toBeLessThan(140)
})

test.each([
  [REGIONAL_SITE_GENERATOR_VERSION, '5f473c9d08478329d73bafa07eb59af51657236552214f30b00dcb484e05a7fe'],
  [ALPINE_HORNS_GENERATOR_VERSION, '6b6737ce61d9219da723870ad64e37ed611ac893243609f46a2a7a37a8b2fec7'],
] as const)('generator %i rebuilds the previous alpine voxel data for existing saves', (version, expected) => {
  const terrain = new Terrain('alpen:Hochgrat', version, 768, 'wild', 'alpen')
  const blocks = terrain.generate(-7, -5)
  const fingerprint = createHash('sha256').update(new Uint8Array(blocks.buffer, blocks.byteOffset, blocks.byteLength)).digest('hex')
  expect(fingerprint).toBe(expected)
  expect(() => new Terrain('alpen:Hochgrat', REGIONAL_SITE_GENERATOR_VERSION - 1)).toThrow('neu erzeugt')
})

test('a seeded alpine horn rises sharply from the same mountainside', () => {
  const seed = 'alpen:Schneekamm'
  const previous = new Terrain(seed, REGIONAL_SITE_GENERATOR_VERSION, 1024, 'archipelago', 'alpen')
  const alpine = new Terrain(seed, ALPINE_HORNS_GENERATOR_VERSION, 1024, 'archipelago', 'alpen')
  const x = -260, z = -119
  const height = alpine.surface(x, z)
  expect(height).toBeGreaterThan(previous.surface(x, z) + 50)
  const drops = Array.from({ length: 12 }, (_, i) => height -
    alpine.surface(x + 16 * Math.cos(i * Math.PI / 6), z + 16 * Math.sin(i * Math.PI / 6)))
  expect(drops.filter(drop => drop > 50).length).toBeGreaterThanOrEqual(8)
  expect(alpine.mountainAscents.length).toBeGreaterThan(0)
})
