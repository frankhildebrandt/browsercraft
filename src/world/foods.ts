import { forageBlocks } from '../blocks/definitions/forage/catalog'
import type { FoodPlant } from '../blocks/families/forage-block'
import { Block, Item } from './block-ids'
import type { IslandBiome } from './biomes'

export const foods = forageBlocks.map(block => block.food)
export const foodForBiome = new Map<IslandBiome, FoodPlant>(foods.map(food => [food.biome, food]))
export const foodByBlock = new Map(foods.map(food => [food.block, food]))
export type FoodItem = Pick<FoodPlant, 'item' | 'name' | 'shape' | 'nutrition' | 'color'>
export interface PreparedFood extends FoodItem { iconBlock: number }

export const preparedFoods: readonly PreparedFood[] = [{
  item: Item.RoastedSaltbeans, name: 'Geröstete Salzbohnen', shape: 'pod', nutrition: 34, color: '#b57243',
  iconBlock: Block.SaltbeanBramble,
}]

export const foodByItem = new Map([...foods, ...preparedFoods].map(food => [food.item, food]))
