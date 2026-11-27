import { expect, test } from 'vitest'
import { tradeCategory } from '../src/game/trade/item-category'
import { traderBuys, traderWares } from '../src/game/trade/assortment'
import { buyPrice, sellPrice } from '../src/game/trade/pricing'
import { TRADER_ROLES } from '../src/game/trade/trader-roles'
import type { IslandBiome } from '../src/world/biomes'
import { biomes } from '../src/world/biomes'
import { Block, Item } from '../src/world/block-ids'
import { foodByItem, foodForBiome } from '../src/world/foods'

const islands: IslandBiome[] = ['temperate', ...Object.keys(biomes) as IslandBiome[]]

test('every trader offers 8 to 16 different tradeable wares on every kind of island', () => {
  for (const role of TRADER_ROLES) for (const biome of islands) for (const seed of [1, 99, 4242]) {
    const wares = traderWares(role, seed, biome)
    expect(wares.length, `${role} ${biome}`).toBeGreaterThanOrEqual(8)
    expect(wares.length).toBeLessThanOrEqual(16)
    expect(new Set(wares).size).toBe(wares.length)
    for (const id of wares) expect(sellPrice(role, id), `${role} ${id}`).toBeGreaterThanOrEqual(1)
  }
})

test('the same trader always has the same wares and traders of different islands differ', () => {
  for (const role of TRADER_ROLES) expect(traderWares(role, 7, 'wueste')).toEqual(traderWares(role, 7, 'wueste'))
  const lists = new Set([1, 2, 3, 4, 5].map(seed => traderWares('curio', seed, 'temperate').join()))
  expect(lists.size).toBeGreaterThan(1)
})

test('the general store sells light, basic tools and local food', () => {
  const wares = traderWares('merchant', 3, 'wueste')
  expect(wares).toEqual(expect.arrayContaining([Block.Torch, Item.Axe, Item.StonePick, Block.Chest]))
  expect(wares).toContain(foodForBiome.get('wueste')!.item)
})

test('the grocer sells food and seeds, the builder local building material, the curio dealer rare pieces', () => {
  for (const id of traderWares('grocer', 5, 'suedsee')) expect(['food', 'seed', 'resource']).toContain(tradeCategory(id))
  expect(traderWares('grocer', 5, 'suedsee')).toContain(foodForBiome.get('suedsee')!.item)
  const builder = traderWares('builder', 5, 'vulkan')
  expect(builder).toContain(Block.Basalt)
  for (const id of builder) expect(['rock', 'soil', 'wood', 'building', 'resource']).toContain(tradeCategory(id))
  for (const id of traderWares('curio', 5, 'alpen')) expect(['gem', 'curio', 'decor']).toContain(tradeCategory(id))
})

test('traders buy their own wares and goods of their trade, but nothing too cheap to pay for', () => {
  const wares = traderWares('grocer', 5, 'suedsee')
  const hearty = [...foodByItem.values()].reduce((best, food) => food.nutrition > best.nutrition ? food : best)
  expect(traderBuys('grocer', wares, hearty.item)).toBe(true)
  expect(traderBuys('grocer', wares, Block.GoldOre)).toBe(false)
  expect(traderBuys('merchant', traderWares('merchant', 5, 'alpen'), Block.GoldOre)).toBe(true)
  expect(traderBuys('builder', traderWares('builder', 5, 'alpen'), Block.Stone)).toBe(false)
  for (const role of TRADER_ROLES) {
    for (const id of traderWares(role, 5, 'alpen')) if (traderBuys(role, traderWares(role, 5, 'alpen'), id)) expect(buyPrice(id)).toBeGreaterThan(0)
  }
})
