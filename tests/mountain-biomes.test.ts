import { expect, test } from 'vitest'
import { viewRange } from '../src/render/view-range'
import { Block } from '../src/world/block-ids'
import { islandBiome } from '../src/world/biomes'
import { GENERATOR_VERSION } from '../src/world/grid'
import { IslandShape } from '../src/world/island-shape'
import { mountainSpine } from '../src/world/mountain-spine'
import { seedHash } from '../src/world/noise'
import { Terrain } from '../src/world/terrain'

test.each(['wild', 'atoll', 'elbow', 'archipelago'] as const)('the alpine crest stays connected above the foothills on %s', shape => {
  const seed = 'alpen:Hochgrat'
  const outline = new IslandShape(seedHash(seed), 1024, shape)
  const terrain = new Terrain(seed, GENERATOR_VERSION, 1024, shape, 'alpen')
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
  expect(viewRange(38, 104, .85, undefined, 256, 850).far).toBeLessThan(60)
  expect(viewRange(38, 104, 0, 9, 256, 850)).toEqual(viewRange(38, 104, 0, 9, 256))
})

test('the previous generator cannot be instantiated again', () => {
  expect(() => new Terrain('alpen:Hochgrat', GENERATOR_VERSION - 1)).toThrow('neu erzeugt')
})
