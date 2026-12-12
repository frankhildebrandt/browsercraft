import { forageBlocks } from '../blocks/definitions/forage/catalog'
import type { FoodPlant } from '../blocks/families/forage-block'
import { Item } from './block-ids'
import type { IslandBiome } from './biomes'

export const foods = forageBlocks.map(block => block.food)
export const foodForBiome = new Map<IslandBiome, FoodPlant>(foods.map(food => [food.biome, food]))
export const foodByBlock = new Map(foods.map(food => [food.block, food]))
export type FoodItem = Pick<FoodPlant, 'item' | 'name' | 'shape' | 'nutrition' | 'color'>
export interface PreparedFood extends FoodItem {
  iconBlock: number
  action: string
  ingredient: number
  count: number
}

/** The ingredient supplies the silhouette and atlas tile. Keep the existing saltbean recipe first on the wire. */
function dish(item: number, name: string, nutrition: number, color: string, action: string, ingredient: number, count: number): PreparedFood {
  const plant = foods.find(food => food.item === ingredient)!
  return { item, name, nutrition, color, action, ingredient, count, shape: plant.shape, iconBlock: plant.block }
}

export const preparedFoods = [
  dish(Item.RoastedSaltbeans, 'Geröstete Salzbohnen', 34, '#b57243', 'rösten', Item.Saltbeans, 1),
  dish(Item.BerryLeather, 'Brombeer-Fruchtleder', 30, '#85304f', 'dörren', Item.Blackberries, 3),
  dish(Item.OatCakes, 'Hafenhaferfladen', 35, '#c98947', 'backen', Item.HarborOats, 1),
  dish(Item.BakedPear, 'Gebackene Dornbirne', 24, '#ca773b', 'backen', Item.ThornPear, 1),
  dish(Item.DriedPlums, 'Gedörrte Hangpflaumen', 32, '#752f57', 'dörren', Item.SlopePlums, 2),
  dish(Item.SloePreserve, 'Reifschlehenmus', 28, '#5c438e', 'einkochen', Item.FrostSloes, 3),
  dish(Item.BakedDewcaps, 'Gebackene Taukappen', 23, '#bc7243', 'backen', Item.Dewcaps, 1),
  dish(Item.BrineChips, 'Salzfruchtchips', 31, '#e0ba6e', 'dörren', Item.Brinefruit, 2),
  dish(Item.RoastedPods, 'Geröstete Glutdornschoten', 22, '#a23c21', 'rösten', Item.CinderPods, 1),
  dish(Item.ApricotSlices, 'Bernsteinaprikosenschnitten', 34, '#c86a2d', 'dörren', Item.AmberApricots, 2),
]

export const foodByItem = new Map([...foods, ...preparedFoods].map(food => [food.item, food]))
