import { blocks } from '../blocks/catalog'
import type { CraftStation } from '../blocks/block-type'
import type { Recipe } from '../items/recipes'
import { Block } from '../world/block-ids'
import { foodByItem } from '../world/foods'
import type { Inventory, Stack } from './inventory'

export { recipes } from '../items/recipes'
export type { Recipe, CraftStation }
export const stationLabel = { bench: 'Werkbank', furnace: 'Schmelzofen', mill: 'Mahlstein', market: 'Handelswaage', loom: 'Gewichtswebstuhl', stamp: 'Gerstenstampfe' } as const
export const stationActivity = {
  bench: { action: 'herstellen', required: 'Eine benutzte Werkbank ist erforderlich.' },
  furnace: { action: 'schmelzen', required: 'Ein benutzter Schmelzofen ist erforderlich.' },
  mill: { action: 'mahlen', required: 'Ein benutzter Mahlstein ist erforderlich.' },
  loom: { action: 'weben', required: 'Ein benutzter Webstuhl ist erforderlich.' },
  stamp: { action: 'stampfen', required: 'Die Gerstenstampfe braucht Wasser auf dem Rad.' },
  market: { action: 'tauschen', required: 'Eine benutzte Handelswaage ist erforderlich.' },
} as const
export function recipeActivity(recipe: Recipe) {
  if (recipe.result.id === Block.WindgrainLoaf) return { action: 'backen' }
  if (recipe.result.id === Block.Brick || recipe.result.id === Block.Terracotta) return { action: 'brennen' }
  const food = foodByItem.get(recipe.result.id)
  if (food && 'action' in food) return { action: food.action }
  return stationActivity[recipe.station ?? 'bench']
}
export const stationFor = (id: number) => blocks[id]?.station

export function scale(stack: Stack, amount: number): Stack {
  return { id: stack.id, count: stack.count * amount }
}

export const COAL_HEAT = 8

export const furnaceCost = (recipe: Recipe) => recipe.station === 'furnace' ? recipe.heat ?? 1 : 0

export function craftStatus(inventory: Inventory, recipe: Recipe, station?: CraftStation, heat = 0) {
  if (recipe.station && station !== recipe.station) {
    return { maximum: 0, reason: stationActivity[recipe.station].required }
  }
  const cost = furnaceCost(recipe)
  if (cost > heat) return { maximum: 0, reason: heat
    ? 'Die Resthitze reicht für dieses Rezept nicht.' : 'Der Ofen ist kalt. Heize ihn mit Kohle an.' }
  const available = Math.min(...recipe.ingredients.map(item => Math.floor(inventory.count(item.id) / item.count)))
  if (!available) return { maximum: 0, reason: 'Zutaten fehlen.' }
  let maximum = cost ? Math.min(available, Math.floor(heat / cost)) : available
  while (maximum && !inventory.plan(recipe.ingredients.map(item => scale(item, maximum)), scale(recipe.result, maximum))) maximum--
  return { maximum, reason: maximum ? '' : 'Inventar voll.' }
}

export function craftRecipe(inventory: Inventory, recipe: Recipe, amount: number, station?: CraftStation, heat = 0): string {
  const status = craftStatus(inventory, recipe, station, heat)
  if (!Number.isInteger(amount) || amount < 1 || amount > status.maximum ||
    !inventory.exchange(recipe.ingredients.map(item => scale(item, amount)), scale(recipe.result, amount))) {
    return status.reason || 'Die Herstellung war nicht möglich.'
  }
  return ''
}
