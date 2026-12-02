import { craftStatus, furnaceCost, recipeActivity, recipes, stationLabel } from '../game/crafting'
import type { RecipePattern } from '../items/recipe-registry'
import type { Session } from '../game/session'
import { itemInfo } from '../items/catalog'
import { button, el, iconNode } from './elements'

export interface RecipeCardContext {
  session: Session
  icon: (id: number) => string
  craft: (index: number, amount: number) => void
  status: (index: number) => ReturnType<typeof craftStatus>
}

const itemName = (id: number) => itemInfo(id)!.name

/** Show a recipe's inputs and output, then let the player confirm a transaction. */
export function recipeDetails(context: RecipeCardContext, index: number, family: readonly number[], select: (index: number) => void) {
  const { icon, craft, status } = context
  const recipe = recipes[index]!
  const { maximum, reason } = status(index)
  const { id, count } = recipe.result
  const station = recipe.station ? stationLabel[recipe.station] : 'Von Hand'
  const heat = furnaceCost(recipe)
  const card = el('section', 'recipe-details')
  const diagram = el('div', 'recipe-diagram')
  const arrow = el('span', 'recipe-arrow', '→')
  arrow.setAttribute('aria-hidden', 'true')
  const result = el('div', 'recipe-result')
  result.append(iconNode(id, icon), el('strong', '', `×${count}`))
  const ingredients = ingredientList(context, index)
  diagram.append(recipe.pattern ? patternGrid(context, recipe.pattern, recipe.station === 'bench' ? 3 : 2) : ingredients, arrow, result)
  card.append(el('h4', '', itemName(id)), el('p', 'muted', heat ? `${station} · ${heat} Hitze pro Vorgang` : station), diagram)
  if (recipe.pattern) card.append(ingredients)
  if (family.length > 1) card.append(variantSelect(index, family, select))

  const { action } = recipeActivity(recipe)
  const verb = action.charAt(0).toUpperCase() + action.slice(1)
  const actions = el('div', 'recipe-actions')
  const make = button(verb, () => craft(index, 1))
  make.dataset.focus = 'recipe-make'
  make.disabled = !maximum
  actions.append(make)
  if (maximum > 1) {
    const all = button(`Alle ×${maximum}`, () => craft(index, maximum))
    all.dataset.focus = 'recipe-make-all'
    actions.append(all)
  }
  if (reason) card.append(el('p', 'recipe-status', reason))
  card.append(actions)
  return card
}

function ingredientList({ session, icon }: RecipeCardContext, index: number) {
  const list = el('ul', 'recipe-ingredients')
  list.setAttribute('aria-label', 'Zutaten')
  for (const { id, count } of recipes[index]!.ingredients) {
    const have = session.inventory.count(id)
    const item = el('li', have < count ? 'missing' : '')
    const amounts = el('span', 'recipe-amounts', `${have}/${count}`)
    amounts.setAttribute('aria-label', `${have} vorhanden, ${count} benötigt`)
    item.append(iconNode(id, icon), el('span', '', itemName(id)), amounts)
    list.append(item)
  }
  return list
}

function patternGrid({ icon }: RecipeCardContext, pattern: RecipePattern, size: 2 | 3) {
  const grid = el('div', 'recipe-grid')
  grid.style.gridTemplateColumns = `repeat(${size}, 1fr)`
  grid.setAttribute('role', 'group')
  grid.setAttribute('aria-label', `Anordnung im ${size} × ${size}-Raster`)
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const id = pattern[row]?.[col]
      const field = el('span', 'recipe-field')
      field.title = id ? itemName(id) : 'Leer'
      field.setAttribute('aria-label', `Reihe ${row + 1}, Spalte ${col + 1} · ${field.title}`)
      field.setAttribute('role', 'img')
      if (id) field.append(iconNode(id, icon))
      grid.append(field)
    }
  }
  return grid
}

function variantSelect(index: number, family: readonly number[], select: (index: number) => void) {
  const field = el('label', 'recipe-variants', 'Variante')
  const variants = el('select')
  variants.dataset.focus = 'recipe-variant'
  for (const id of family) {
    const recipe = recipes[id]!
    const label = recipe.ingredients.map(item => `${item.count} × ${itemName(item.id)}`).join(', ')
    const option = el('option', '', `${itemName(recipe.result.id)} · ${label}`)
    option.value = String(id)
    option.selected = id === index
    variants.append(option)
  }
  variants.addEventListener('change', () => {
    const preview = field.closest('.recipe-preview')
    select(Number(variants.value))
    preview?.querySelector<HTMLSelectElement>('select')?.focus()
  })
  field.append(variants)
  return field
}
