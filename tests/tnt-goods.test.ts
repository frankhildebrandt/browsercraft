import { expect, test } from 'vitest'
import { catalog } from '../src/blocks/catalog'
import { recipes } from '../src/items/recipes'
import { traderWares } from '../src/game/trade/assortment'
import { itemValue } from '../src/game/trade/item-value'
import { tradeCategory } from '../src/game/trade/item-category'
import { buyPrice, sellPrice } from '../src/game/trade/pricing'
import { Block } from '../src/world/block-ids'
import { faceTile } from '../src/world/tiles'

test('TNT is mixed at the workbench from sulfur, coal and sand', () => {
  const recipe = recipes.find(({ result }) => result.id === Block.Tnt)
  expect(recipe).toMatchObject({ station: 'bench', result: { count: 1 } })
  expect(recipe!.ingredients.map(({ id }) => id).sort()).toEqual([Block.Sand, Block.Coal, Block.Sulfur].sort())
})

test('TNT is a dear curiosity every curio dealer sells and a free building material', () => {
  expect(itemValue(Block.Tnt)).toBeGreaterThan(15)
  expect(sellPrice('curio', Block.Tnt)).toBeGreaterThan(25)
  expect(buyPrice(Block.Tnt)).toBeLessThan(sellPrice('curio', Block.Tnt)!)
  for (const seed of [1, 2, 3]) expect(traderWares('curio', seed, 'temperate')).toContain(Block.Tnt)
  expect(traderWares('grocer', 1, 'temperate')).not.toContain(Block.Tnt)
  expect(tradeCategory(Block.Tnt)).toBe('curio')
  expect(catalog).toContain(Block.Tnt)
})

test('TNT shows a lettered side and a fused top', () => {
  const side = faceTile(Block.Tnt, 0), top = faceTile(Block.Tnt, 1), bottom = faceTile(Block.Tnt, -1)
  expect(new Set([side, top, bottom]).size).toBe(3)
})
