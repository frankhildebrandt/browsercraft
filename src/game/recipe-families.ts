import { doorKinds } from '../blocks/definitions/doors/catalog'
import type { Recipe } from '../items/recipes'
import { woodBase } from '../world/wood-species'

/** A recipe family as the recipe book shows it: one tile for `primary`, the other `variants` in the detail view. */
export interface RecipeChoice { primary: number; variants: number[]; craftable: boolean }

const doorFamily = new Map(doorKinds.map(kind => [kind.id, doorKinds[0]!.id]))

/**
 * Family key of a recipe: wooden variants share their oak original, doors of every timber the first door kind, and
 * alternative recipes of one result that result.
 */
export function recipeFamily({ result }: Recipe): number {
  return doorFamily.get(result.id) ?? woodBase(result.id)
}

/** Group recipe indices into families, in the order each family first appears. */
export function recipeFamilies(entries: readonly Recipe[]): number[][] {
  const families = new Map<number, number[]>()
  entries.forEach((recipe, index) => {
    const key = recipeFamily(recipe)
    families.set(key, [...families.get(key) ?? [], index])
  })
  return [...families.values()]
}

/**
 * Turn families into tile choices: a family's first craftable recipe leads, the rest appear in its detail view, and families
 * with anything craftable come before the others while each part keeps its order.
 */
export function arrangeFamilies(families: readonly number[][], craftable: (index: number) => boolean): RecipeChoice[] {
  const choices = families.map(family => {
    const primary = family.find(craftable) ?? family[0]!
    return { primary, variants: family.filter(index => index !== primary), craftable: craftable(primary) }
  })
  return [...choices.filter(choice => choice.craftable), ...choices.filter(choice => !choice.craftable)]
}
