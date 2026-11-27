import { craftStatus, recipeActivity, recipes, stationLabel } from '../game/crafting'
import type { RecipeChoice } from '../game/recipe-families'
import type { Session } from '../game/session'
import { itemInfo } from '../items/catalog'
import { button, el, iconNode } from './elements'

export type CraftStatus = ReturnType<typeof craftStatus>

/** What a recipe details card needs from the recipe book. */
export interface RecipeCardContext {
  session: Session
  icon: (id: number) => string
  craft: (index: number, amount: number) => void
  status: (index: number) => CraftStatus
  /** Whether recipes that cannot be crafted right now are listed; read when a card opens. */
  readonly showLocked: boolean
}

const recipeName = (index: number) => itemInfo(recipes[index]!.result.id)!.name

/** Variants of a choice that the pocket lists: the craftable ones, and the others too when locked recipes show. */
export function pocketVariants(choice: RecipeChoice, { status, showLocked }: Pick<RecipeCardContext, 'status' | 'showLocked'>) {
  return choice.variants.filter(index => showLocked || !status(index).reason)
}

/** Hover card of a recipe family: ingredients and status of its leading recipe, then the pocket of other variants. */
export function recipeDetails(context: RecipeCardContext, choice: RecipeChoice) {
  const { primary } = choice
  const recipe = recipes[primary]!
  const status = context.status(primary)
  const label = el('p', 'ingredient-label')
  const station = recipe.station ? stationLabel[recipe.station] : 'Von Hand'
  const info = el('p', 'recipe-status',
    [station, `${status.maximum * recipe.result.count} Stück herstellbar`, status.reason].filter(Boolean).join(' · '))
  const card = el('div', 'recipe-details')
  card.append(el('h4', '', `${recipe.result.count} × ${recipeName(primary)}`), ingredientList(context, primary, label), label, info)
  if (status.maximum > 1) {
    const all = button(`Alle ×${status.maximum}`, () => context.craft(primary, status.maximum), 'recipe-all')
    all.dataset.focus = `craft-all-${primary}`
    card.append(all)
  }
  const variants = pocketVariants(choice, context)
  if (variants.length) card.append(variantPocket(context, variants))
  return card
}

/** Ingredient icons with the amount owned and needed; hovering or focusing one names it in `label`. */
function ingredientList({ session, icon }: RecipeCardContext, index: number, label: HTMLElement) {
  const ingredients = el('ul', 'ingredients')
  ingredients.setAttribute('aria-label', 'Zutaten')
  for (const item of recipes[index]!.ingredients) {
    const have = session.inventory.count(item.id)
    const title = itemInfo(item.id)!.name
    const entry = el('li', have < item.count ? 'missing' : '')
    entry.tabIndex = 0
    entry.setAttribute('aria-label', `${title} · ${have} vorhanden · ${item.count} benötigt`)
    nameOnHover(entry, label, title)
    entry.append(iconNode(item.id, icon), el('span', 'ingredient-count', `${have}/${item.count}`))
    ingredients.append(entry)
  }
  return ingredients
}

/** Show `title` in `label` while `node` is hovered or focused. */
function nameOnHover(node: HTMLElement, label: HTMLElement, title: string) {
  const show = () => { label.textContent = title }
  const hide = () => { label.textContent = '' }
  node.addEventListener('pointerenter', show)
  node.addEventListener('pointerleave', () => { if (document.activeElement !== node) hide() })
  node.addEventListener('focus', show)
  node.addEventListener('blur', () => { if (!node.matches(':hover')) hide() })
}

/** The second pocket: other woods or alternative recipes of the family, each crafted once by a click. */
function variantPocket({ icon, craft, status }: RecipeCardContext, variants: readonly number[]) {
  const pocket = el('div', 'recipe-pocket')
  const label = el('p', 'ingredient-label')
  const row = el('div', 'recipe-pocket-row')
  row.setAttribute('role', 'group')
  row.setAttribute('aria-label', 'Weitere Varianten')
  for (const index of variants) {
    const { reason, maximum } = status(index)
    const name = recipeName(index)
    const action = recipeActivity(recipes[index]!).action
    const variant = button('', () => { if (!reason) craft(index, 1) }, `menu-icon craft-icon recipe-variant${reason ? ' locked' : ''}`)
    variant.dataset.focus = `craft-${index}`
    variant.setAttribute('aria-disabled', String(Boolean(reason)))
    variant.setAttribute('aria-label', reason ? `${name} · ${reason}` : `${name} ${action} · ${maximum} möglich`)
    variant.append(iconNode(recipes[index]!.result.id, icon))
    nameOnHover(variant, label, reason ? `${name} · ${reason}` : `${name} · ${maximum} möglich`)
    row.append(variant)
  }
  pocket.append(el('p', 'recipe-pocket-title', 'Weitere Varianten'), row, label)
  return pocket
}
