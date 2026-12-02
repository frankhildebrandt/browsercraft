import { blocks } from '../blocks/catalog'
import type { CraftStation } from '../blocks/block-type'
import type { Recipe } from '../items/recipes'
import { Block } from '../world/block-ids'
import type { Inventory, Stack } from './inventory'

export { recipes } from '../items/recipes'
export type { Recipe, CraftStation }
export const stationLabel = { bench: 'Werkbank', furnace: 'Schmelzofen', mill: 'Mahlstein', market: 'Handelswaage', loom: 'Gewichtswebstuhl', stamp: 'Gerstenstampfe' } as const
export const stationActivity = {
  bench: { title: 'Herstellung', action: 'herstellen', done: 'hergestellt', required: 'Eine benutzte Werkbank ist erforderlich.' },
  furnace: { title: 'Ofenrezepte', action: 'schmelzen', done: 'geschmolzen', required: 'Ein benutzter Schmelzofen ist erforderlich.' },
  mill: { title: 'Mahlen', action: 'mahlen', done: 'gemahlen', required: 'Ein benutzter Mahlstein ist erforderlich.' },
  loom: { title: 'Weben', action: 'weben', done: 'gewebt', required: 'Ein benutzter Webstuhl ist erforderlich.' },
  stamp: { title: 'Gerste stampfen', action: 'stampfen', done: 'gestampft', required: 'Die Gerstenstampfe braucht Wasser auf dem Rad.' },
  market: { title: 'Tauschhandel', action: 'tauschen', done: 'eingetauscht', required: 'Eine benutzte Handelswaage ist erforderlich.' },
} as const
export const recipeActivity = (recipe: Recipe) => recipe.result.id === Block.WindgrainLoaf
  ? { action: 'backen', done: 'gebacken' } : stationActivity[recipe.station ?? 'bench']
export const stationFor = (id: number) => blocks[id]?.station

export function scale(stack: Stack, amount: number): Stack {
  return { id: stack.id, count: stack.count * amount }
}

export function craftStatus(inventory: Inventory, recipe: Recipe, station?: CraftStation) {
  if (recipe.station && station !== recipe.station) {
    return { maximum: 0, reason: stationActivity[recipe.station].required }
  }
  const available = Math.min(...recipe.ingredients.map(item => Math.floor(inventory.count(item.id) / item.count)))
  if (!available) return { maximum: 0, reason: 'Zutaten fehlen.' }
  let maximum = available
  while (maximum && !inventory.plan(recipe.ingredients.map(item => scale(item, maximum)), scale(recipe.result, maximum))) maximum--
  return { maximum, reason: inventory.plan(recipe.ingredients, recipe.result) ? '' : 'Inventar voll.' }
}

export function craftRecipe(inventory: Inventory, recipe: Recipe, amount: number, station?: CraftStation): string {
  const status = craftStatus(inventory, recipe, station)
  if (!Number.isInteger(amount) || amount < 1 || amount > status.maximum ||
    !inventory.exchange(recipe.ingredients.map(item => scale(item, amount)), scale(recipe.result, amount))) {
    return status.reason || 'Die Herstellung war nicht möglich.'
  }
  return ''
}
