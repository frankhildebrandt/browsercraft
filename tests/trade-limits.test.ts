import { expect, test } from 'vitest'
import { Inventory, INVENTORY_SIZE, STACK_LIMIT } from '../src/game/inventory'
import { buyLimit, sellLimit, tradeCount } from '../src/game/trade/trade-limits'
import { Block, Item } from '../src/world/block-ids'

const torches = { item: Block.Torch, price: 2, left: 30 }

test('the most a player can buy is bounded by stock, Taler, one stack and free space', () => {
  expect(buyLimit(torches, 100, new Inventory())).toEqual({ max: 30 })
  expect(buyLimit({ ...torches, left: 80 }, 1000, new Inventory())).toEqual({ max: STACK_LIMIT })
  expect(buyLimit(torches, 9, new Inventory())).toEqual({ max: 4 })
  expect(buyLimit({ item: Item.Axe, price: 8, left: 3 }, 100, new Inventory())).toEqual({ max: 1 })
})

test('a ware that cannot be bought says why', () => {
  const full = new Inventory(Array.from({ length: INVENTORY_SIZE }, () => ({ id: Block.Stone, count: STACK_LIMIT })))
  expect(buyLimit({ ...torches, left: 0 }, 100, new Inventory())).toEqual({ max: 0, reason: 'ausverkauft' })
  expect(buyLimit(torches, 1, new Inventory())).toEqual({ max: 0, reason: 'zu teuer' })
  expect(buyLimit(torches, 100, full)).toEqual({ max: 0, reason: 'kein Platz' })
  const almost = new Inventory(full.snapshot())
  almost.slots[0] = { id: Block.Torch, count: STACK_LIMIT - 3 }
  expect(buyLimit(torches, 100, almost)).toEqual({ max: 3 })
})

test('the most a player can sell is what it owns, up to the daily limit and one stack', () => {
  const inventory = new Inventory()
  inventory.add(Block.GoldOre, 70)
  const ore = { item: Block.GoldOre, price: 4, left: 20 }
  expect(sellLimit(ore, inventory)).toEqual({ max: 20 })
  expect(sellLimit({ ...ore, left: 0 }, inventory)).toEqual({ max: 0, reason: 'genug für heute' })
  expect(sellLimit(ore, new Inventory())).toEqual({ max: 0, reason: 'nichts zum Verkaufen' })
})

test('the chosen amount is clamped to the limit', () => {
  expect(tradeCount('1', 7)).toBe(1)
  expect(tradeCount('5', 7)).toBe(5)
  expect(tradeCount('5', 3)).toBe(3)
  expect(tradeCount('max', 7)).toBe(7)
  expect(tradeCount('max', 0)).toBe(0)
})
