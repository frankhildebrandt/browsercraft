import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { craftRecipe, recipes } from '../src/game/crafting'
import { Inventory } from '../src/game/inventory'
import { Block, Item } from '../src/world/block-ids'
import { ALPINE_HORNS_GENERATOR_VERSION, REGIONAL_SITE_GENERATOR_VERSION, chunkOf, columnIndex, localOf } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { faceTile } from '../src/world/tiles'
import { IslandWeather, WEATHER_BLEND, WEATHER_PHASE } from '../src/world/weather'

test('shallow lignite supplies the furnace and flint makes a firestarter', () => {
  const terrain = new Terrain('temperate:Kohlengrund', undefined, 512, 'oval', 'temperate')
  const x = -5, z = 4
  const coalBed = terrain.generate(chunkOf(x), chunkOf(z))[columnIndex(localOf(x), terrain.surface(x, z) - 2, localOf(z))]
  expect(coalBed).toBe(Block.BrownCoal)
  const inventory = new Inventory()
  inventory.add(blocks[coalBed].drop, 1)
  inventory.add(Block.CopperOre, 1)
  const copper = recipes.find(recipe => recipe.result.id === Item.CopperIngot)!
  expect(craftRecipe(inventory, copper, 1, 'furnace')).toBe('')
  expect(inventory.count(Item.CopperIngot)).toBe(1)
  expect(inventory.count(Block.Coal)).toBe(0)

  inventory.add(Block.Flint, 1)
  inventory.add(Item.Rod, 1)
  const ignition = recipes.find(recipe => recipe.result.id === Item.Firestarter && recipe.ingredients.some(({ id }) => id === Block.Flint))!
  expect(craftRecipe(inventory, ignition, 1, 'bench')).toBe('')
})

test('high alpine snow leaves varied stone visible and the same strata continue below ground', () => {
  const seed = 'alpen:Hochgrat'
  const old = new Terrain(seed, REGIONAL_SITE_GENERATOR_VERSION, 1024, 'oval', 'alpen')
  const terrain = new Terrain(seed, ALPINE_HORNS_GENERATOR_VERSION, 1024, 'oval', 'alpen')
  const snow: ReadonlySet<number> = new Set([Block.Snow, Block.SnowyGranite, Block.Ice])
  const materials = new Set<number>()
  let oldSnowline = Infinity, snowline = Infinity
  let peak = { x: 0, z: 0, height: 0 }
  for (let z = -432; z < 432; z += 4) for (let x = -432; x < 432; x += 4) {
    const [oldHeight, oldBlock] = old.sampleSurface(x, z)
    if (snow.has(oldBlock)) oldSnowline = Math.min(oldSnowline, oldHeight)
    const [height, block] = terrain.sampleSurface(x, z)
    if (snow.has(block)) snowline = Math.min(snowline, height)
    if (height > peak.height) peak = { x, z, height }
    if (height >= 100) materials.add(block)
  }
  expect(snowline).toBeGreaterThan(oldSnowline + 55)
  const rocks = [Block.Granite, Block.Shale, Block.BlueSlate, Block.Limestone, Block.Serpentine]
  for (const block of [...rocks, Block.PaleScree, Block.SnowyGranite, Block.Snow]) expect(materials).toContain(block)
  const { x, z, height } = peak
  const column = terrain.generate(chunkOf(x), chunkOf(z))
  const buried = new Set<number>()
  for (let y = height - 160; y < height - 5; y++) buried.add(column[columnIndex(localOf(x), y, localOf(z))])
  expect(rocks.filter(rock => buried.has(rock)).length).toBeGreaterThanOrEqual(3)
  expect(faceTile(Block.SnowyGranite, 1)).toBe(faceTile(Block.Snow, 1))
  expect(faceTile(Block.SnowyGranite, -1)).toBe(faceTile(Block.Granite, -1))
  expect(faceTile(Block.SnowyGranite, 0)).not.toBe(faceTile(Block.Snow, 0))
  expect(blocks[Block.SnowyGranite].drop).toBe(Block.Granite)
})

test('natural snowfall settles over time and the ground stays snowy after the last flakes', () => {
  const weather = new IslandWeather('Schneekamm', 'alpen')
  const times = Array.from({ length: 160 }, (_, phase) => phase * WEATHER_PHASE)
  const arriving = times.find(time => time > 0 && weather.sample(time - 1).snow === 0 && weather.sample(time + 60).snow > .5)!
  const departing = times.find(time => time > 0 && weather.sample(time - 1).snow > .5 && weather.sample(time + 60).snow === 0)!
  expect(arriving).toBeDefined()
  expect(departing).toBeDefined()
  expect(weather.sample(arriving + 18).snowCover).toBeLessThan(weather.sample(arriving + 55).snowCover)
  const afterSnowfall = departing + WEATHER_BLEND + 13
  const melting = weather.sample(afterSnowfall)
  expect(melting.snow).toBe(0)
  expect(melting.snowCover).toBeGreaterThan(.2)
  expect(weather.sample(departing + WEATHER_BLEND + 69).snowCover).toBe(0)
  expect(new IslandWeather('Schneekamm', 'alpen').sample(afterSnowfall)).toEqual(melting)
})
