import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { craftRecipe } from '../src/game/crafting'
import { Inventory } from '../src/game/inventory'
import { recipes } from '../src/items/recipes'
import { biomes, type IslandBiome } from '../src/world/biomes'
import { ATLAS_SIZE, decorativeTile } from '../src/world/atlas-layout'
import { Block } from '../src/world/block-ids'
import { BIOME_TRAILS_GENERATOR_VERSION, chunkOf, columnIndex, localOf } from '../src/world/grid'
import { regionalBlockIds } from '../src/world/regional-block-ids'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { Terrain } from '../src/world/terrain'
import { WATERLINE } from '../src/world/ocean'

const climates = ['temperate', ...Object.keys(biomes)] as IslandBiome[]

test('each biome has its own craftable finish and two sites that use it', () => {
  expect(ATLAS_SIZE).toBeLessThanOrEqual(4096)
  const ids = climates.map(biome => regionalBlockIds[biome])
  expect(new Set(ids).size).toBe(climates.length)
  for (const biome of climates) {
    const id = regionalBlockIds[biome]
    expect(blocks[id], biome).toBeDefined()
    expect(decorativeTile(id), biome).toBeDefined()
    const recipe = recipes.find(({ result }) => result.id === id)!
    expect(recipe?.station, biome).toBe('bench')
    const inventory = new Inventory()
    for (const item of recipe.ingredients) expect(inventory.add(item.id, item.count)).toBe(true)
    expect(craftRecipe(inventory, recipe, 1, 'bench')).toBe('')
    expect(inventory.count(id)).toBe(4)

    const designs = islandPrefabCatalog.signaturesFor(biome)
    expect(designs, biome).toHaveLength(2)
    for (const design of designs) {
      const palette = prefabPalette(biome, design, 0)
      const build = (seed: number) => new IslandPrefab(design, [0, 52, 0], seed, palette, () => 51, undefined, 0)
      const plans = Array.from({ length: 24 }, (_, seed) => build(seed))
      expect(plans[0].configuration.size, design.name).toBeGreaterThanOrEqual(2)
      expect(new Set(plans.map(plan => [...plan.configuration][0][1])).size, design.name).toBe(3)
      expect(plans.every(plan => [...plan.overview()].some(([, block]) => block === id)), design.name).toBe(true)
    }
  }
})

test('each regional site can be placed on a matching island', () => {
  const absent: string[] = []
  for (const biome of climates) {
    const missing = new Set(islandPrefabCatalog.signaturesFor(biome))
    for (let index = 0; index < 12 && missing.size > 0; index++) {
      const terrain = new Terrain(`${biome}:Fundfahrt ${index}~reich`, BIOME_TRAILS_GENERATOR_VERSION, 768, 'oval', biome)
      for (const { design } of terrain.prefabs) missing.delete(design)
    }
    absent.push(...[...missing].map(design => design.id))
  }
  expect(absent).toEqual([])
})

test.each(['mediterran', 'alpen', 'perlenlagune', 'mondseen'] as const)('generated chunk data and overview agree in %s', biome => {
  const habitat = ({ alpen: 'mountain', mediterran: 'shore', perlenlagune: 'reef', mondseen: 'reef' })[biome]
  let site: { terrain: Terrain; prefab: IslandPrefab } | undefined
  for (let i = 0; i < 4 && !site; i++) {
    const terrain = new Terrain(`${biome}:Fundfahrt ${i}~reich`, undefined, 768, 'oval', biome)
    const prefab = terrain.prefabs.find(p => p.design.family === 'regional' && p.design.site === habitat)
    if (prefab) site = { terrain, prefab }
  }
  expect(site).toBeDefined()
  const { terrain, prefab } = site!
  const [[x, y, z]] = [...prefab.overview()].find(([, id]) => id === regionalBlockIds[biome])!
  const data = terrain.generate(chunkOf(x), chunkOf(z))
  expect(data[columnIndex(localOf(x), y, localOf(z))]).toBe(regionalBlockIds[biome])
  if (prefab.design.site === 'reef') {
    const level = terrain.waterlineAt(x, z)
    expect(prefab.topY).toBeLessThan(level)
    for (const height of [1, 2]) {
      const [ox, oy, oz] = prefab.world(0, height, -prefab.length)
      const entrance = terrain.generate(chunkOf(ox), chunkOf(oz))
      expect(entrance[columnIndex(localOf(ox), oy, localOf(oz))]).toBe(Block.Water)
    }
    if (biome === 'mondseen') expect(level).toBeGreaterThan(WATERLINE)
  }
})

test('the mountain hut aligns pitched slate edges and shutters with its entrance in every orientation', () => {
  const design = islandPrefabCatalog.signaturesFor('alpen').find(s => s.id.endsWith('-refuge'))!
  const palette = prefabPalette('alpen', design, 0)
  for (let rotation = 0; rotation < 4; rotation++) {
    const p = new IslandPrefab(design, [0, 52, 0], 0, palette, () => 51, undefined, rotation)
    const blocks = new Set([...p.overview()].map(([, id]) => id))
    for (const side of [1, 3]) expect(blocks).toContain(Block.SlateRoof + (rotation + side) % 4)
    for (const x of [-2, 2]) {
      expect(p.writtenBlock(p.world(x, 2, p.length))).toBe(Block.AlpineShutterWindow + rotation % 2)
    }
    for (const x of [0, 1]) expect(p.writtenBlock(p.world(x, 2, p.length))).toBe(Block.Air)
  }
})
