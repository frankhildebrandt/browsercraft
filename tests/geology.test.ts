import { expect, test } from 'vitest'
import { craftRecipe, recipes, stationFor } from '../src/game/crafting'
import { Inventory } from '../src/game/inventory'
import { makeSurfaces } from '../src/render/materials'
import { biomes, islandBiome } from '../src/world/biomes'
import { Block, Item, blocks, catalog, itemInfo } from '../src/world/blocks'
import { expandedBiomes } from '../src/world/expanded-biomes'
import { columnVoxel, writeColumnVoxel, type ColumnVoxels } from '../src/world/column-voxels'
import { veinBlock, visitVeins } from '../src/world/geology'
import { geologyMaterials, minerals, woodSpecies } from '../src/world/geology-materials'
import { AREA, GENERATOR_VERSION, MIN_Y, SIZE, WIDTH, cellIndex, chunkOf, columnIndex } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { meshColumn } from '../src/world/mesher'
import { WATERLINE } from '../src/world/ocean'
import { Terrain } from '../src/world/terrain'
import { ATLAS_SIZE, ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION, TILE_STRIDE, faceTile } from '../src/world/tiles'
import { packBlockDelta } from '../src/world/voxel-delta'
import { World, validPackedDelta } from '../src/world/world'
import { woods, woodVariant } from '../src/world/wood-species'

test('17 new profiles extend the pool without changing the version 7 biome assignment', () => {
  expect(Object.keys(expandedBiomes)).toHaveLength(17)
  expect(Object.keys(biomes)).toHaveLength(55)
  for (const id of Object.keys(expandedBiomes)) {
    expect(islandBiome(id + ':Probe', 7)).not.toBe(id)
    expect(islandBiome(id + ':Probe', GENERATOR_VERSION)).toBe(id)
  }
  for (let seed = 0; seed < 30; seed++) {
    const name = 'Bestehende Insel ' + seed
    expect(islandBiome(name, 7)).toBe(islandBiome(name, 6))
  }
})

test.each(Object.entries(expandedBiomes))('%s has its own surface and starter timber', (id, profile) => {
  const terrain = new Terrain(id + ':Revier')
  const height = terrain.surface(0, 0)
  expect(height).toBeGreaterThan(WATERLINE + 2)
  const starter = terrain.generate(0, 0)
  expect(starter[columnIndex(0, height + 1, 0)]).toBe(Block.Air)
  expect(starter[columnIndex(0, height + 2, 0)]).toBe(Block.Air)
  expect([...profile.terrain, profile.accent]).toContain(starter[columnIndex(0, height, 0)])
  expect(starter.includes(profile.log)).toBe(true)
  expect(starter.includes(profile.leaves)).toBe(true)
  expect(starter[columnIndex(3, terrain.surface(3, 2) - 5, 2)]).toBe(Block.Ore)
})

test.each(Object.keys(biomes))('%s contains every mineral across its depth bands', id => {
  const { geology } = new Terrain(id + ':Aderprobe')
  const found = new Set<number>()
  for (let y = 24; y > -190; y--) {
    for (let z = -12; z <= 12; z++) {
      for (let x = -12; x <= 12; x++) {
        found.add(veinBlock(x, y, z, Block.Stone, geology!))
      }
    }
  }
  expect(minerals.filter(material => !found.has(material.id))).toEqual([])
})

test('bulk mineral pockets match individual voxels across chunk seams, layer changes and clipped heights', () => {
  const geology = { seed: 0xabcd1234, minerals: [Block.CopperOre, Block.GoldOre] as const }
  for (const [x, z, bottom, end] of [[-32, -16, MIN_Y - 4, 77], [-16, -16, -129, 32], [0, 16, 1, 155], [16, 16, 1, 1]]) {
    const actual = new Uint16Array(AREA * (end - bottom)).fill(Block.Stone)
    visitVeins(geology, x, z, bottom, end, (index, y, block) => {
      if (index < 0 || index >= AREA || y < bottom || y >= end) throw new Error('out of bounds mineral')
      actual[index + (y - bottom) * AREA] = block
    })
    const mismatch = actual.findIndex((block, i) => block !== veinBlock(x + i % SIZE, bottom + Math.floor(i / AREA),
      z + Math.floor((i % AREA) / SIZE), Block.Stone, geology))
    expect(mismatch).toBe(-1)
  }
})

test('carving into a new section preserves implicit ores, seabed, water and bedrock', () => {
  const oceanFloor = Int16Array.from({ length: AREA }, (_, i) => [0, -5, -35, -118, MIN_Y][i % 5])
  const column: ColumnVoxels = {
    data: new Uint16Array(0), sections: new Map(), oceanFloor, geology: { seed: 347, x: -SIZE, z: SIZE },
  }
  for (const y of [-1, -37, -118, MIN_Y + 1]) {
    const cy = chunkOf(y), start = cy * SIZE
    const expected = Uint16Array.from({ length: SIZE * AREA }, (_, i) =>
      columnVoxel(column, i % SIZE, start + Math.floor(i / AREA), Math.floor(i % AREA / SIZE)))
    expected[columnIndex(2, y - start, 6)] = Block.Air
    writeColumnVoxel(column, 2, y, 6, Block.Air)
    expect(column.sections.get(cy)).toEqual(expected)
  }
})

test('a deep diamond vein is visible at a chunk seam and saved edits override procedural ore', () => {
  const world = new World('mine', 'mangroven:Aderprobe')
  let sample: Vec3 | undefined
  for (let y = -123; !sample && y > MIN_Y; y--) {
    for (let z = -64; z <= 64; z++) {
      const id = veinBlock(-1, y, z, Block.Stone, world.terrain.geology!)
      if (id === Block.DiamondOre) sample = [-1, y, z]
    }
  }
  expect(sample).toBeDefined()
  const [x, y, z] = sample!
  const cz = chunkOf(z)
  const neighbors = (active: World) => {
    for (const cx of [0, -1]) active.acceptData(cx, cz, active.request(cx, cz).revision, active.terrain.generate(cx, cz))
  }
  neighbors(world)
  expect(world.read(x, y, z)).toBe(Block.DiamondOre)
  expect(world.columns.get(`-1,${cz}`)?.sections.size).toBe(0)
  world.set(0, y, z, Block.Air)
  const mesh = meshColumn(world.meshData(-1, cz)!, [undefined, world.meshData(0, cz)], -1, cz)
  const diamondTile = faceTile(Block.DiamondOre, 0)
  const u = (diamondTile % ATLAS_TILES * TILE_STRIDE + TILE_GUTTER) / ATLAS_SIZE
  const v = 1 - (Math.floor(diamondTile / ATLAS_TILES) * TILE_STRIDE + TILE_GUTTER + TILE_RESOLUTION) / ATLAS_SIZE
  const uv = mesh.find(section => section.y === chunkOf(y) * SIZE)?.land?.uv
  expect(uv?.some((coord, index) =>
    index % 2 === 0 && Math.abs(coord - u) < 1e-6 && Math.abs(uv[index + 1] - v) < 1e-6)).toBe(true)
  expect(world.set(x, y, z, Block.Air)).toBe(true)
  expect(world.snapshot()).toContain(packBlockDelta(cellIndex(x, y, z), Block.Air))
  const restored = new World('restored', world.seed, world.snapshot())
  neighbors(restored)
  expect(restored.read(...sample!)).toBe(Block.Air)
  expect(restored.set(...sample!, Block.DiamondOre)).toBe(true)
  expect(restored.snapshot()).not.toContain(packBlockDelta(cellIndex(x, y, z), Block.DiamondOre))
})

test.each(['vulkan', 'basaltwueste', 'aschelande'])('%s has an enclosed flat lava surface', id => {
  const terrain = new Terrain(id + ':Glutprobe', GENERATOR_VERSION, WIDTH)
  const cells = new Set<number>()
  const radius = terrain.width / (2 * SIZE)
  for (let cz = -radius; cz < radius; cz++) {
    for (let cx = -radius; cx < radius; cx++) {
      const column = terrain.generate(cx, cz)
      for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
        const height = terrain.surface(cx * SIZE + x, cz * SIZE + z)
        if (height >= 0 && column[columnIndex(x, height, z)] === Block.Lava) cells.add(height)
      }
    }
  }
  expect([...cells]).toEqual([WATERLINE + 9])
})

test('all new materials have unique render tiles and supported block or item IDs', () => {
  const surfaces = makeSurfaces()
  const allTiles = new Set<number>()
  for (const { id, finish, drop } of geologyMaterials) {
    const tile = faceTile(id, 0)
    expect(surfaces[tile]).toBeDefined()
    expect(catalog).toContain(id)
    expect(itemInfo(id)?.block).toBe(id)
    expect(validPackedDelta(packBlockDelta(cellIndex(0, 120, 0), id))).toBe(true)
    allTiles.add(tile)
    if (drop) {
      expect(itemInfo(drop[0])?.block).toBeUndefined()
      expect(itemInfo(drop[0])?.name).toBe(drop[1])
    }
    if (finish === 'wood') {
      const rings = faceTile(id, 1)
      expect(surfaces[rings]).toBeDefined()
      expect(blocks[id].burnTicks).toBeGreaterThan(0)
      allTiles.add(rings)
    }
  }
  expect(allTiles.size).toBe(geologyMaterials.length + woodSpecies.length)
  expect(surfaces[faceTile(Block.Lava, 1)].emission.some(value => value > 150)).toBe(true)
})

test('every log species can bootstrap the existing survival tool progression', () => {
  for (const wood of woods) {
    const inventory = new Inventory()
    const bench = woodVariant(Block.Bench, wood)
    const pick = woodVariant(Item.WoodPick, wood)
    const recipeFor = (id: number) => recipes.find(recipe => recipe.result.id === id)!
    inventory.add(wood.log, 3)
    expect(craftRecipe(inventory, recipeFor(wood.boards), 3)).toBe('')
    expect(craftRecipe(inventory, recipeFor(bench), 1)).toBe('')
    expect(craftRecipe(inventory, recipeFor(wood.rod), 1)).toBe('')
    expect(craftRecipe(inventory, recipeFor(pick), 1, stationFor(bench))).toBe('')
    expect(inventory.count(bench)).toBe(1)
    expect(inventory.count(pick)).toBe(1)
    expect(inventory.count(wood.boards)).toBe(3)
  }
})
