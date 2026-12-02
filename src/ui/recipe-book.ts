import { craftStatus, recipes } from '../game/crafting'
import { arrangeFamilies, recipeFamilies } from '../game/recipe-families'
import type { Session } from '../game/session'
import { itemInfo } from '../items/catalog'
import { button, el, iconNode } from './elements'
import { searchField, searchText } from './inventory-search'
import { recipeDetails } from './recipe-details'
import type { RecipeCardContext } from './recipe-details'

const families = recipeFamilies(recipes)
const names = recipes.map(recipe => itemInfo(recipe.result.id)!.name)
const searchableNames = names.map(searchText)

export class RecipeBook {
  private query = ''
  private onlyCraftable = false
  private allStations = false
  private selected?: number

  constructor(private readonly icon: (id: number) => string, private readonly craft: (index: number, amount: number) => void) {}

  reset() {
    this.query = ''
    this.onlyCraftable = false
    this.allStations = false
    this.selected = undefined
  }

  render(session: Session) {
    const station = session.activeStation
    const view = el('section', 'recipes')
    const filters = el('div', 'recipe-filters')
    const list = el('div', 'recipe-list icon-grid')
    list.dataset.scroll = 'recipes'
    list.setAttribute('role', 'group')
    list.setAttribute('aria-label', 'Rezepte')
    const preview = el('div', 'recipe-preview')
    const context = this.context(session)
    const update = () => this.update(context, list, preview)
    const refilter = () => { list.scrollTop = 0; update() }
    filters.append(this.checkbox('Nur machbare', 'recipe-craftable', this.onlyCraftable, value => {
      this.onlyCraftable = value
      refilter()
    }))
    if (station) filters.append(this.checkbox('Alle Stationen', 'recipe-stations', this.allStations, value => {
      this.allStations = value
      refilter()
    }))
    update()
    view.append(el('h3', '', 'Rezeptbuch'), searchField('Rezept suchen', 'recipe-query', this.query, value => {
      this.query = value
      refilter()
    }), filters, list, preview)
    return view
  }

  private context(session: Session): RecipeCardContext {
    const statuses = new Map<number, ReturnType<typeof craftStatus>>()
    const station = session.activeStation
    const status = (index: number) => {
      if (!statuses.has(index)) statuses.set(index, craftStatus(session.inventory, recipes[index]!, station, session.furnaceHeat))
      return statuses.get(index)!
    }
    return { session, icon: this.icon, craft: this.craft, status }
  }

  private update(context: RecipeCardContext, list: HTMLElement, preview: HTMLElement) {
    const station = context.session.activeStation
    const needle = searchText(this.query)
    const craftable = (index: number) => Boolean(context.status(index).maximum)
    const matches = families.map(family => family.filter(index => {
      const required = recipes[index]!.station
      const inScope = !station || this.allStations || required === station || (!required && station === 'bench')
      return inScope && searchableNames[index]!.includes(needle) && (!this.onlyCraftable || craftable(index))
    })).filter(family => family.length)
    const choices = arrangeFamilies(matches, craftable)
    const tiles = choices.map(({ primary, variants, craftable }) => {
      const indices = [primary, ...variants]
      const select = button('', () => show(this.selected !== undefined && indices.includes(this.selected) ? this.selected : primary),
        `menu-icon recipe-choice${craftable ? '' : ' unavailable'}`)
      select.dataset.focus = `recipe-${primary}`
      select.title = names[primary]!
      select.setAttribute('aria-label', variants.length ? `${names[primary]} · ${indices.length} Varianten` : names[primary]!)
      select.append(iconNode(recipes[primary]!.result.id, this.icon))
      if (variants.length) select.append(el('span', 'recipe-more', `+${variants.length}`))
      const show = (index: number) => {
        this.selected = index
        for (const tile of tiles) tile.select.setAttribute('aria-pressed', String(tile.select === select))
        preview.replaceChildren(recipeDetails(context, index, indices, show))
      }
      return { indices, select, show }
    })
    list.replaceChildren(...tiles.map(tile => tile.select))
    if (!tiles.length) {
      list.append(el('p', 'muted recipe-empty', 'Keine passenden Rezepte.'))
      preview.replaceChildren()
      return
    }
    const selected = this.selected
    const tile = selected === undefined ? undefined : tiles.find(tile => tile.indices.includes(selected))
    if (tile && selected !== undefined) tile.show(selected)
    else tiles[0]!.show(tiles[0]!.indices[0]!)
  }

  private checkbox(label: string, key: string, checked: boolean, update: (value: boolean) => void) {
    const field = el('label', 'check')
    const input = el('input')
    input.type = 'checkbox'
    input.checked = checked
    input.dataset.focus = key
    input.addEventListener('change', () => update(input.checked))
    field.append(input, label)
    return field
  }
}
