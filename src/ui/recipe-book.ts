import { craftStatus, recipeActivity, recipes, stationActivity, stationLabel } from '../game/crafting'
import type { Recipe } from '../game/crafting'
import type { Session } from '../game/session'
import { itemInfo } from '../items/catalog'
import { button, el, iconNode } from './elements'
import type { InventoryHover } from './inventory-hover'
import { searchField, searchText } from './inventory-search'

export class RecipeBook {
  private query = ''

  constructor(private readonly icon: (id: number) => string, private readonly hover: InventoryHover,
    private readonly craft: (index: number, amount: number) => void) {}

  reset() { this.query = '' }

  render(session: Session) {
    const view = el('div', 'recipes')
    const station = session.activeStation
    const activity = stationActivity[station ?? 'bench']
    view.append(el('h3', '', activity.title))
    const list = el('div', 'recipe-list icon-grid')
    list.dataset.scroll = 'recipes'
    const tiles: Array<{ name: string; node: HTMLElement }> = []
    for (const [index, recipe] of recipes.entries()) {
      if (station && (recipe.station ?? 'bench') !== station) continue
      const status = craftStatus(session.inventory, recipe, station)
      const name = itemInfo(recipe.result.id)!.name
      const tile = el('div', 'recipe-tile')
      const make = button('', () => {
        if (!status.reason) this.craft(index, 1)
      }, 'menu-icon craft-icon')
      make.dataset.focus = `craft-${index}`
      make.setAttribute('aria-label', `${name} ${recipeActivity(recipe).action}`)
      make.setAttribute('aria-disabled', String(Boolean(status.reason)))
      make.append(iconNode(recipe.result.id, this.icon))
      tile.append(make)
      this.hover.watch(tile, make, () => this.details(session, recipe, index, name, status), list)
      tiles.push({ name: searchText(name), node: tile })
      list.append(tile)
    }
    const empty = el('p', 'muted recipe-empty', 'Keine passenden Rezepte.')
    const filter = () => {
      this.hover.clear()
      const needle = searchText(this.query)
      for (const { name, node } of tiles) node.hidden = !name.includes(needle)
      empty.hidden = tiles.some(({ node }) => !node.hidden)
    }
    const search = searchField('Rezept suchen', 'recipe-query', this.query, value => {
      this.query = value
      list.scrollTop = 0
      filter()
    })
    list.append(empty)
    filter()
    view.append(search, list)
    return view
  }

  private details(session: Session, recipe: Recipe, index: number, name: string, status: ReturnType<typeof craftStatus>) {
    const card = el('div', 'recipe-details')
    const ingredients = el('ul', 'ingredients')
    ingredients.setAttribute('aria-label', 'Zutaten')
    const label = el('p', 'ingredient-label')
    for (const item of recipe.ingredients) {
      const have = session.inventory.count(item.id)
      const title = itemInfo(item.id)!.name
      const entry = el('li', have < item.count ? 'missing' : '')
      entry.tabIndex = 0
      entry.setAttribute('aria-label', `${title} · ${have} vorhanden · ${item.count} benötigt`)
      const show = () => { label.textContent = title }
      const hide = () => { label.textContent = '' }
      entry.addEventListener('pointerenter', show)
      entry.addEventListener('pointerleave', () => { if (document.activeElement !== entry) hide() })
      entry.addEventListener('focus', show)
      entry.addEventListener('blur', () => { if (!entry.matches(':hover')) hide() })
      entry.append(iconNode(item.id, this.icon), el('span', 'ingredient-count', `${have}/${item.count}`))
      ingredients.append(entry)
    }
    const station = recipe.station ? stationLabel[recipe.station] : 'Von Hand'
    const info = el('p', 'recipe-status', [station, `${status.maximum * recipe.result.count} Stück herstellbar`, status.reason].filter(Boolean).join(' · '))
    card.append(el('h4', '', `${recipe.result.count} × ${name}`), ingredients, label, info)
    if (status.maximum > 1) {
      const all = button(`Alle ×${status.maximum}`, () => this.craft(index, status.maximum), 'recipe-all')
      all.dataset.focus = `craft-all-${index}`
      card.append(all)
    }
    return card
  }
}
