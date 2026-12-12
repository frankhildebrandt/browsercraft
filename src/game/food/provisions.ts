import type { IslandBiome } from '../../world/biomes'
import { Item } from '../../world/block-ids'
import { foodForBiome, preparedFoods } from '../../world/foods'
import { habitatOf, type Habitat } from '../combat/fauna'

/** Where no local harvest has its own recipe, the dock imports a staple from a similar landscape. */
const staples: Record<Habitat, number> = {
  forest: Item.BerryLeather, meadow: Item.OatCakes, steppe: Item.BakedPear, mountain: Item.DriedPlums,
  frost: Item.SloePreserve, marsh: Item.BakedDewcaps, coast: Item.BrineChips, ember: Item.RoastedPods, ruin: Item.ApricotSlices,
}

export function islandDish(biome: IslandBiome) {
  const local = foodForBiome.get(biome)?.item
  return preparedFoods.find(food => food.ingredient === local) ?? preparedFoods.find(food => food.item === staples[habitatOf(biome)])!
}
