import type { CraftStation } from '../blocks/block-type'
import type { Stack } from '../game/inventory'

export type RecipePattern = readonly (readonly (number | null)[])[]

export interface Recipe {
  result: Stack
  ingredients: Stack[]
  station?: CraftStation
  pattern?: RecipePattern
  heat?: number
}

function stackKey({ id, count }: Stack) { return count === 1 ? String(id) : `${id}x${count}` }

/** Keep deployed wire indices stable when content authors add or regroup material definitions. */
export class RecipeRegistry {
  readonly entries: readonly Recipe[]

  constructor(recipes: readonly Recipe[], published: readonly string[]) {
    const available = new Map<string, Recipe>()
    for (const recipe of recipes) {
      const key = RecipeRegistry.key(recipe)
      if (available.has(key)) throw new Error(`Rezept ${key} wurde mehrfach registriert.`)
      available.set(key, recipe)
    }
    const assigned = published.map(key => {
      const recipe = available.get(key)
      if (!recipe) throw new Error(`Veröffentlichter Rezeptplatz für ${key} ist nicht belegt.`)
      available.delete(key)
      return recipe
    })
    this.entries = Object.freeze([...assigned, ...available.values()])
  }

  static key({ result, ingredients, station }: Recipe) {
    const inputs = [...ingredients].sort((a, b) => a.id - b.id || a.count - b.count)
    return `${stackKey(result)}/${inputs.map(stackKey).join('+')}/${station ?? 'hand'}`
  }
}
