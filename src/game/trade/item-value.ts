import { blocks } from '../../blocks/catalog'
import type { CraftStation } from '../../blocks/block-type'
import { itemCatalog } from '../../items/catalog'
import { recipes } from '../../items/recipes'
import type { Recipe } from '../../items/recipes'
import { Block, Item } from '../../world/block-ids'
import { COAL_HEAT, furnaceCost } from '../crafting'
import { foodByItem } from '../../world/foods'
import { isCrafted, tradeCategory } from './item-category'
import type { TradeCategory } from './item-category'

/** Base value in Taler of one gathered item of each category; crafted items derive theirs from their recipes. */
const gatheredValue: Readonly<Record<TradeCategory, number>> = {
  food: 1, seed: 3, plant: 1.5, tool: 8, light: 4, gem: 24, ore: 6, metal: 10, wood: 2.5, leaves: .4, rock: 1.2, soil: .5,
  building: 2, decor: 6, curio: 14, resource: 2,
}
/** Gathered items worth notably more or less than their category. */
const COAL_VALUE = 3
const specialValues: ReadonlyMap<number, number> = new Map([
  [Block.Coal, COAL_VALUE], [Block.BrownCoal, COAL_VALUE], [Item.Crystal, 12], [Item.Sunprism, 16], [Item.BrinePearl, 16], [Item.StormRivet, 16],
])
const RARE_TIER_VALUE = 1.7
const NUTRITION_PER_TALER = 3
/** Share added for the work of crafting, so a product is worth a little more than its ingredients. */
const CRAFT_PREMIUM = 1.1
const MAX_ITEM_ID = 0xffff
const stationWork: Readonly<Record<CraftStation | 'hand', number>> = { hand: 0, bench: .5, furnace: .5, mill: .5, market: 1, loom: .5, stamp: .5 }

const recipesFor = new Map<number, Recipe[]>()
for (const recipe of recipes) recipesFor.set(recipe.result.id, [...recipesFor.get(recipe.result.id) ?? [], recipe])

/** Value of an item found in the world: by nutrition for food, otherwise by category with rarer ores higher. */
function gathered(id: number, category: TradeCategory) {
  const food = foodByItem.get(id)
  if (food) return Math.max(1, food.nutrition / NUTRITION_PER_TALER)
  const special = specialValues.get(id)
  if (special !== undefined) return special
  const rare = category === 'ore' && (blocks[id]?.tier ?? 0) > 1
  return gatheredValue[category] * (rare ? RARE_TIER_VALUE : 1)
}

const values = new Map<number, number>()

/**
 * Value of one item made by `recipe`, or undefined when an ingredient has no value or is still being valued further
 * up the chain, which keeps recipe cycles from feeding on themselves.
 */
function recipeValue(recipe: Recipe, pending: Set<number>) {
  const { result, ingredients, station } = recipe
  let total = stationWork[station ?? 'hand'] + COAL_VALUE * furnaceCost(recipe) / COAL_HEAT
  for (const { id, count } of ingredients) {
    const value = pending.has(id) ? undefined : valueOf(id, pending)
    if (value === undefined) return
    total += value * count
  }
  return total * CRAFT_PREMIUM / result.count
}

/** The cheapest way to get an item: gathering it if it occurs naturally, otherwise its cheapest recipe. */
function valueOf(id: number, pending: Set<number>): number | undefined {
  if (values.has(id)) return values.get(id)
  const category = tradeCategory(id)
  if (!category) return
  pending.add(id)
  const made = (recipesFor.get(id) ?? []).map(recipe => recipeValue(recipe, pending)).filter(value => value !== undefined)
  pending.delete(id)
  const found = isCrafted(id) && made.length ? Infinity : gathered(id, category)
  const value = Math.min(found, ...made)
  values.set(id, value)
  return value
}

/** Value every item once in ascending id order, so recipe cycles resolve the same way on every machine. */
function valueTable() {
  if (!values.size) {
    for (let id = 1; id <= MAX_ITEM_ID; id++) if (itemCatalog.get(id)) valueOf(id, new Set())
  }
  return values
}

/** Base value in Taler of one item `id`, or undefined for items that are not traded. Prices derive from it. */
export function itemValue(id: number): number | undefined {
  return valueTable().get(id)
}
