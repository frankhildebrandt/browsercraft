import { expect, test } from 'vitest'
import { itemCatalog } from '../src/items/catalog'
import { tradeCategory } from '../src/game/trade/item-category'
import { itemValue } from '../src/game/trade/item-value'
import { buyPrice, dailyStock, sellPrice } from '../src/game/trade/pricing'
import { TRADER_ROLES } from '../src/game/trade/trader-roles'
import { Block, Item } from '../src/world/block-ids'
import { foodByItem } from '../src/world/foods'

const tradeable = Array.from({ length: 0x10000 }, (_, id) => id).filter(id => itemCatalog.get(id) && tradeCategory(id))

test('water, lava and blocks that only drop something else are not traded', () => {
  for (const id of [Block.Water, Block.Lava, Block.Meadow, Block.Ore, Block.Air]) expect(tradeCategory(id)).toBeUndefined()
  expect(tradeable.length).toBeGreaterThan(600)
})

test('items fall into categories matching what they are', () => {
  expect(tradeCategory(Block.Log)).toBe('wood')
  expect(tradeCategory(Block.Stone)).toBe('rock')
  expect(tradeCategory(Block.Sand)).toBe('soil')
  expect(tradeCategory(Block.CopperOre)).toBe('ore')
  expect(tradeCategory(Item.CopperIngot)).toBe('metal')
  expect(tradeCategory(Item.Axe)).toBe('tool')
  expect(tradeCategory(Block.Torch)).toBe('light')
  expect(tradeCategory(Item.Crystal)).toBe('gem')
  expect(tradeCategory(Block.Brick)).toBe('building')
  expect(tradeCategory([...foodByItem.keys()][0])).toBe('food')
  expect(tradeCategory(Block.FanCoral)).toBe('curio')
})

test('every tradeable item has a positive value that crafting cannot multiply', () => {
  for (const id of tradeable) expect(itemValue(id), itemCatalog.get(id)!.name).toBeGreaterThan(0)
  expect(3 * itemValue(Block.Boards)!).toBeGreaterThan(itemValue(Block.Log)!)
  expect(itemValue(Item.CopperPick)!).toBeGreaterThan(3 * itemValue(Item.CopperIngot)!)
  expect(itemValue(Item.CopperIngot)!).toBeGreaterThan(itemValue(Block.CopperOre)!)
})

test('food is worth more the more it satisfies', () => {
  const foods = [...foodByItem.values()].sort((a, b) => a.nutrition - b.nutrition)
  expect(itemValue(foods[0].item)!).toBeLessThan(itemValue(foods.at(-1)!.item)!)
})

test('no trader buys any item for as much as any trader sells it, so buying and selling never pays', () => {
  for (const id of tradeable) {
    const cheapest = Math.min(...TRADER_ROLES.map(role => sellPrice(role, id)!))
    expect(Number.isInteger(cheapest) && cheapest >= 1, itemCatalog.get(id)!.name).toBe(true)
    const offer = buyPrice(id)
    expect(Number.isInteger(offer) && offer >= 0).toBe(true)
    expect(offer, itemCatalog.get(id)!.name).toBeLessThan(cheapest)
  }
})

test('cheap bulk goods are not bought at all and valuable goods are', () => {
  expect(buyPrice(Block.Sand)).toBe(0)
  expect(buyPrice(Block.Stone)).toBe(0)
  expect(buyPrice(Item.Diamond)).toBeGreaterThan(5)
})

test('daily stock is larger for cheap goods and never empty', () => {
  for (const id of tradeable) expect(dailyStock(id)).toBeGreaterThanOrEqual(1)
  expect(dailyStock(Block.Torch)).toBeGreaterThan(dailyStock(Item.Diamond))
  expect(dailyStock(Item.Axe)).toBeLessThanOrEqual(3)
})
