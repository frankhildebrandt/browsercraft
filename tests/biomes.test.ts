import { expect, test } from 'vitest'
import { bodyClear } from '../src/game/player'
import { makeSurfaces } from '../src/render/materials'
import { biomes, islandBiome } from '../src/world/biomes'
import type { LegacyBiomeId } from '../src/world/biomes'
import { Block, catalog, itemInfo } from '../src/world/blocks'
import { GENERATOR_VERSION, MAX, MIN, chunkOf, columnIndex } from '../src/world/grid'
import { WATERLINE } from '../src/world/ocean'
import { Terrain } from '../src/world/terrain'
import { ATLAS_TILES, faceTile } from '../src/world/tiles'
import { World, validPackedDelta } from '../src/world/world'

const materials: Record<LegacyBiomeId, number[]> = {
  mediterran: [Block.Limestone, Block.Terracotta, Block.OliveLeaves],
  sumpf: [Block.Peat, Block.Mud, Block.Reeds, Block.WillowLeaves],
  wueste: [Block.DuneSand, Block.Sandstone, Block.Cactus],
  steppe: [Block.DryGrass, Block.RedClay],
  vulkan: [Block.Basalt, Block.Cinder, Block.Emberstone],
  urban: [Block.Asphalt, Block.Brick, Block.Concrete],
  regenwald: [Block.JungleSoil, Block.JungleLeaves, Block.Bamboo],
  nadelwald: [Block.PineDuff, Block.Needles],
  schlamm: [Block.Mud, Block.Silt],
  winterlande: [Block.Snow, Block.Ice, Block.Needles],
  alpen: [Block.AlpineTurf, Block.Granite],
  klippen: [Block.Chalk, Block.Shale],
  suedsee: [Block.CoralSand, Block.Coral, Block.PalmLeaves],
}

const cases = Object.entries(materials) as [LegacyBiomeId, number[]][]

test.each(cases)('%s is a complete island with its own materials, safe arrival and survival resources', (biome, expected) => {
  const world = new World(biome, biome + ':Lotsenholm', [], GENERATOR_VERSION, true, undefined, 256, 'wild')
  const { terrain } = world
  expect(terrain.biome).toBe(biome)
  const available = new Set<number>()
  for (let z = chunkOf(MIN); z <= chunkOf(MAX); z++) {
    for (let x = chunkOf(MIN); x <= chunkOf(MAX); x++) {
      for (const id of terrain.generate(x, z)) available.add(id)
    }
  }
  expect([...expected, Block.Water, Block.Log, biome === 'alpen' ? Block.Granite : Block.Stone, Block.Ore].filter(id => !available.has(id))).toEqual([])
  const height = terrain.surface(0, 0)
  const spawn = terrain.generate(0, 0)
  expect(height).toBeGreaterThan(WATERLINE + 2)
  expect(spawn[columnIndex(0, height + 1, 0)]).toBe(Block.Air)
  expect(spawn[columnIndex(0, height + 2, 0)]).toBe(Block.Air)
  const nearby = [[0, 0], [-1, 0], [0, -1], [-1, -1]].some(([x, z]) => terrain.generate(x, z).includes(Block.Log))
  expect(nearby).toBe(true)
  expect(spawn[columnIndex(3, terrain.surface(3, 2) - 5, 2)]).toBe(Block.Ore)
  expect(terrain.generate(-1, 0)).toEqual(new Terrain(world.seed, terrain.version, terrain.width, terrain.shape).generate(-1, 0))

  const [dx, dy, dz] = world.dock.position
  const cx = chunkOf(dx), cz = chunkOf(dz)
  world.acceptData(cx, cz, world.request(cx, cz).revision, terrain.generate(cx, cz))
  expect(world.dock.atLanding(world.dock.position)).toBe(true)
  expect(bodyClear([dx, dy, dz], world.read)).toBe(true)
  expect(terrain.surface(Math.floor(world.dock.moored[0]), Math.floor(world.dock.moored[2]))).toBeLessThanOrEqual(WATERLINE)
  expect(terrain.surface(MAX, 0)).toBeLessThan(WATERLINE)
})

test('plain seeds distribute biomes while old layout metadata still resolves their biome', () => {
  const assigned = new Set(Array.from({ length: 512 }, (_, index) => islandBiome('Insel ' + index, GENERATOR_VERSION)))
  expect(assigned.size).toBe(Object.keys(biomes).length)
  expect(islandBiome('vulkan:Kiesel', 5)).toBe('temperate')
})

test('harbors stay on open water across terrain variants', () => {
  for (const id of Object.keys(biomes)) {
    for (let index = 0; index < 16; index++) {
      const seed = `${id}:Hafen ${index}`
      const world = new World('harbor', seed)
      const [x, , z] = world.dock.moored
      expect(world.terrain.surface(Math.floor(x), Math.floor(z)), seed).toBeLessThanOrEqual(WATERLINE)
    }
  }
})

test('the new blocks have atlas tiles, inventory items and backward-compatible world deltas', () => {
  const surfaces = makeSurfaces()
  const world = new World('edits', 'suedsee:Test')
  for (let x = 0; x <= chunkOf(Block.PalmLeaves - Block.Limestone); x++) {
    world.acceptData(x, 0, world.request(x, 0).revision, world.terrain.generate(x, 0))
  }
  for (let id = Block.Limestone; id <= Block.PalmLeaves; id++) {
    const tile = faceTile(id, 1)
    expect(tile).toBeLessThan(ATLAS_TILES ** 2)
    expect(surfaces[tile]).toBeDefined()
    expect(catalog).toContain(id)
    expect(itemInfo(id)?.block).toBe(id)
    expect(world.set(id - Block.Limestone, 80, 0, id)).toBe(true)
  }
  expect(surfaces[faceTile(Block.Emberstone, 1)].emission.some(value => value > 100)).toBe(true)
  expect(world.snapshot().every(validPackedDelta)).toBe(true)
  const reopened = new World('edit-copy', world.seed, world.snapshot())
  reopened.acceptData(2, 0, reopened.request(2, 0).revision, reopened.terrain.generate(2, 0))
  expect(reopened.read(Block.PalmLeaves - Block.Limestone, 80, 0)).toBe(Block.PalmLeaves)
})
