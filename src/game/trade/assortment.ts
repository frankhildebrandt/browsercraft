import { itemCatalog } from '../../items/catalog'
import { recipes } from '../../items/recipes'
import { biomes } from '../../world/biomes'
import type { IslandBiome } from '../../world/biomes'
import { Block, Item } from '../../world/block-ids'
import { foodForBiome } from '../../world/foods'
import { hashAt } from '../../world/noise'
import { WOOD_ID_STRIDE } from '../../world/block-ids'
import { woods } from '../../world/wood-species'
import { islandDish } from '../food/provisions'
import { tradeCategory } from './item-category'
import type { TradeCategory } from './item-category'
import { buyPrice } from './pricing'
import { traderTerms } from './trader-roles'
import type { TraderRole } from './trader-roles'

const MAX_WARES = 16
const MAX_ITEM_ID = 0xffff
type Draw = () => number

/** What every general store stocks: light, basic tools, storage, a campfire, boards and a ladder. */
const storeBasics: readonly number[] = [Block.Torch, Block.Glow, Item.WoodPick, Item.StonePick, Item.Shovel, Item.Hoe, Item.Axe, Item.Firestarter,
  Block.Chest, Block.Campfire, Block.Boards, Block.OakLadder]
/** What every builder stocks besides the island's own rock. */
const builderBasics: readonly number[] = [Block.Stone, Block.Boards, Block.Slabs, Item.Glass, Block.Brick, Block.Terracotta]
const temperateTerrain = [Block.Meadow, Block.Stone, Block.Sand] as const

let categories: ReadonlyMap<TradeCategory, readonly number[]> | undefined

/** Whether `id` is the same tool, torch or furniture as an oak item, only made of another wood. */
function woodVariant(id: number) {
  const wood = id >= WOOD_ID_STRIDE ? woods[Math.floor(id / WOOD_ID_STRIDE)] : undefined
  const base = itemCatalog.get(id % WOOD_ID_STRIDE)
  return Boolean(wood && base && itemCatalog.get(id)?.name === `${base.name} (${wood.name})`)
}

/** Tradeable items of every category in ascending id order; wood variants of the same item are left to the oak one. */
function catalogByCategory() {
  if (categories) return categories
  const sorted = new Map<TradeCategory, number[]>()
  for (let id = 1; id <= MAX_ITEM_ID; id++) {
    const category = itemCatalog.get(id) && !woodVariant(id) && tradeCategory(id)
    if (!category) continue
    const entries = sorted.get(category)
    if (entries) entries.push(id)
    else sorted.set(category, [id])
  }
  return categories = sorted
}

const inCategory = (category: TradeCategory) => catalogByCategory().get(category) ?? []

/** `count` different entries of `pool`, drawn without repetition. */
function pick(pool: readonly number[], count: number, draw: Draw) {
  const left = [...pool]
  const chosen: number[] = []
  while (chosen.length < count && left.length) chosen.push(...left.splice(Math.floor(draw() * left.length), 1))
  return chosen
}

const terrainOf = (biome: IslandBiome) => biome === 'temperate' ? temperateTerrain : biomes[biome].terrain

/** Building blocks made from the island's own ground, fill or coast material. */
function localBuilding(biome: IslandBiome) {
  const local = new Set<number>(terrainOf(biome))
  return [...new Set(recipes.filter(({ result, ingredients }) => tradeCategory(result.id) === 'building' &&
    !woodVariant(result.id) && ingredients.some(({ id }) => local.has(id))).map(({ result }) => result.id))]
}

const otherFoods = (biome: IslandBiome) => inCategory('food').filter(id => id !== foodForBiome.get(biome)?.item)
const localFood = (biome: IslandBiome) => {
  const food = foodForBiome.get(biome)
  return food ? [food.item] : []
}

const assortments: Readonly<Record<TraderRole, (biome: IslandBiome, draw: Draw) => number[]>> = {
  merchant: (biome, draw) => [...storeBasics, ...localFood(biome), ...pick(otherFoods(biome), 1, draw),
    ...pick(inCategory('light').filter(id => !storeBasics.includes(id)), 1, draw), islandDish(biome).ingredient],
  grocer: (biome, draw) => [...localFood(biome), ...pick(otherFoods(biome), 7, draw), ...pick(inCategory('seed'), 3, draw),
    Item.WindgrainFlour, islandDish(biome).item],
  builder: (biome, draw) => {
    const local = terrainOf(biome).filter(id => tradeCategory(id))
    const crafted = localBuilding(biome)
    return [...local, ...builderBasics, ...pick(crafted.length >= 3 ? crafted : inCategory('building'), 5, draw)]
  },
  curio: (_biome, draw) => [Block.Tnt, ...pick(inCategory('gem'), 3, draw), ...pick(inCategory('curio'), 3, draw),
    ...pick(inCategory('decor'), 5, draw)],
}

/**
 * The goods a trader of `role` sells, decided by the trader's `seed` and the island's biome: a fixed core of its
 * trade plus a few drawn extras. Never more than {@link MAX_WARES}, never twice the same item.
 */
export function traderWares(role: TraderRole, seed: number, biome: IslandBiome): number[] {
  let draws = 0
  const draw = () => hashAt(draws++, 3307, 7919, seed)
  return [...new Set(assortments[role](biome, draw))].filter(id => tradeCategory(id)).slice(0, MAX_WARES)
}

/** Whether a trader of `role` with `wares` buys item `id`: its own wares and goods of its trade worth paying for. */
export function traderBuys(role: TraderRole, wares: readonly number[], id: number) {
  const category = tradeCategory(id)
  return Boolean(category) && buyPrice(id) > 0 && (wares.includes(id) || traderTerms[role].buys.includes(category!))
}
