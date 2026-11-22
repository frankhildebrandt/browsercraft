import { Block, Item } from '../world/blocks'
import type { Inventory, Stack } from './inventory'

export interface Recipe { result: Stack; ingredients: Stack[]; bench: boolean }

function recipe(id: number, count: number, ingredients: [number, number][], bench = false): Recipe {
  return { result: { id, count }, ingredients: ingredients.map(([id, count]) => ({ id, count })), bench }
}

export const recipes = [
  recipe(Block.Boards, 3, [[Block.Log, 1]]),
  recipe(Item.Rod, 2, [[Block.Boards, 1]]),
  recipe(Block.Bench, 1, [[Block.Boards, 5]]),
  recipe(Item.WoodPick, 1, [[Block.Boards, 2], [Item.Rod, 2]], true),
  recipe(Item.StonePick, 1, [[Block.Stone, 3], [Item.Rod, 2]], true),
  recipe(Block.Slabs, 2, [[Block.Stone, 3]], true),
  recipe(Block.Glow, 1, [[Item.Crystal, 1], [Block.Boards, 2]], true),
  recipe(Item.Shovel, 1, [[Block.Stone, 1], [Item.Rod, 2]], true),
  recipe(Item.Hoe, 1, [[Block.Stone, 2], [Item.Rod, 2]], true),
  recipe(Item.Axe, 1, [[Block.Stone, 3], [Item.Rod, 2]], true),
  recipe(Block.Campfire, 1, [[Block.Log, 3], [Block.Stone, 4]]),
  recipe(Item.Firestarter, 1, [[Block.Stone, 1], [Item.Rod, 1]], true),
]

export function scale(stack: Stack, amount: number): Stack {
  return { id: stack.id, count: stack.count * amount }
}

export function craftStatus(inventory: Inventory, recipe: Recipe, bench: boolean) {
  if (recipe.bench && !bench) return { maximum: 0, reason: 'Eine benutzte Werkbank ist erforderlich.' }
  const available = Math.min(...recipe.ingredients.map(item => Math.floor(inventory.count(item.id) / item.count)))
  if (!available) return { maximum: 0, reason: 'Zutaten fehlen.' }
  let maximum = available
  while (maximum && !inventory.plan(recipe.ingredients.map(item => scale(item, maximum)), scale(recipe.result, maximum))) maximum--
  return { maximum, reason: inventory.plan(recipe.ingredients, recipe.result) ? '' : 'Inventar voll.' }
}

export function craftRecipe(inventory: Inventory, recipe: Recipe, amount: number, bench: boolean): string {
  const status = craftStatus(inventory, recipe, bench)
  if (!Number.isInteger(amount) || amount < 1 || amount > status.maximum ||
    !inventory.exchange(recipe.ingredients.map(item => scale(item, amount)), scale(recipe.result, amount))) {
    return status.reason || 'Die Herstellung war nicht möglich.'
  }
  return ''
}
