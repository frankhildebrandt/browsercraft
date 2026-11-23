import { forageBlocks } from '../blocks/definitions/forage/catalog'
import type { FoodPlant } from '../blocks/families/forage-block'
import type { IslandBiome } from './biomes'

export const foods = forageBlocks.map(block => block.food)
export const foodForBiome = new Map<IslandBiome, FoodPlant>(foods.map(food => [food.biome, food]))
export const foodByBlock = new Map(foods.map(food => [food.block, food]))
export const foodByItem = new Map(foods.map(food => [food.item, food]))
