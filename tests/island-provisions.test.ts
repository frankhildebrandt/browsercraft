import { expect, test } from 'vitest'
import { craftRecipe, furnaceCost, recipeActivity, recipes } from '../src/game/crafting'
import { islandDish } from '../src/game/food/provisions'
import { Inventory, validSlots } from '../src/game/inventory'
import { initialPrefabChests } from '../src/game/prefab-chests'
import { traderWares } from '../src/game/trade/assortment'
import { itemInfo } from '../src/items/catalog'
import { biomes, type IslandBiome } from '../src/world/biomes'
import { Item } from '../src/world/block-ids'
import { foodByBlock, foodByItem, foodForBiome, preparedFoods } from '../src/world/foods'
import { GENERATOR_VERSION, type Vec3 } from '../src/world/grid'
import type { Terrain } from '../src/world/terrain'

test('all regional dishes use the correct plant, fuel and ingredients and restore more than the raw harvest', () => {
  const regions = ['temperate', ...Object.keys(biomes)] as IslandBiome[]
  const served = new Set<number>()
  for (const biome of regions) {
    const dish = islandDish(biome)
    served.add(dish.item)
    expect(traderWares('merchant', 12, biome)).toContain(dish.ingredient)
    expect(traderWares('grocer', 12, biome)).toContain(dish.item)
    const local = preparedFoods.find(food => food.ingredient === foodForBiome.get(biome)?.item)
    if (local) expect(dish).toBe(local)
  }
  expect(served).toEqual(new Set(preparedFoods.map(dish => dish.item)))
  for (const dish of preparedFoods) {
    expect(itemInfo(dish.item)?.name).toBe(dish.name)
    expect(foodByBlock.get(dish.iconBlock)?.item).toBe(dish.ingredient)
    expect(foodByItem.get(dish.item)).toBe(dish)
    expect(dish.nutrition).toBeGreaterThan(foodByItem.get(dish.ingredient)!.nutrition * dish.count)
    expect(dish.nutrition).toBeLessThanOrEqual(35)
    const recipe = recipes.find(entry => entry.result.id === dish.item)!
    expect(recipeActivity(recipe).action).toBe(dish.action)
    expect(furnaceCost(recipe)).toBe(1)
    const pack = new Inventory([{ id: dish.ingredient, count: dish.count }], 1)
    expect(craftRecipe(pack, recipe, 1, 'furnace', 0)).toBeTruthy()
    expect(craftRecipe(pack, recipe, 1, 'furnace', 1)).toBe('')
    expect(pack.slots).toEqual([{ id: dish.item, count: 1 }])
  }
})

test('travel provisions vary by chest without overwriting authored goods, empty slots in empty chests or missing chests', () => {
  const treasure = { id: Item.Garnet, count: 2 }
  const chests = Array.from({ length: 100 }, (_, x) => ({ at: [x, 30, 0] as Vec3, loot: x ? [treasure] : [] }))
  const sample = (seed: number) => initialPrefabChests({
    version: GENERATOR_VERSION, biome: 'reifgrat', discoveryDensity: 'reich', prefabs: [{ chests, seed }],
  } as unknown as Terrain, ([x]) => x !== 1)
  const first = sample(47)
  expect(first).toHaveLength(98)
  expect(first).toEqual(sample(47))
  expect(first).not.toEqual(sample(48))
  const extras = new Set<number | undefined>()
  for (const [, slots] of first) {
    expect(validSlots(slots, 24)).toBe(true)
    expect(slots[0]).toEqual(treasure)
    extras.add(slots[1]?.id)
  }
  expect(extras).toEqual(new Set([undefined, Item.SloePreserve, Item.FrostSloes]))
})
