import { craftStatus, recipeActivity, recipes, stationActivity } from '../game/crafting'
import { arrangeFamilies, recipeFamilies } from '../game/recipe-families'
import type { RecipeChoice } from '../game/recipe-families'
import type { Session } from '../game/session'
import { itemInfo } from '../items/catalog'
import { button, el, iconNode } from './elements'
import type { InventoryHover } from './inventory-hover'
import { searchField, searchText } from './inventory-search'
import { pocketVariants, recipeDetails } from './recipe-details'
import type { CraftStatus, RecipeCardContext } from './recipe-details'

const families = recipeFamilies(recipes)

interface Tile { name: string; node: HTMLElement; locked: boolean; badge: HTMLElement; craftableMore: number; allMore: number }

/**
 * Recipe list of the inventory: one tile per recipe family, craftable families first. Recipes that cannot be
 * crafted right now are marked and hidden unless the player chooses to show them.
 */
export class RecipeBook {
  private query = ''
  private showLocked = false

  constructor(private readonly icon: (id: number) => string, private readonly hover: InventoryHover,
    private readonly craft: (index: number, amount: number) => void) {}

  reset() { this.query = '' }

  render(session: Session) {
    const station = session.activeStation
    const view = el('div', 'recipes')
    view.append(el('h3', '', stationActivity[station ?? 'bench'].title))
    const context = this.context(session)
    const list = el('div', 'recipe-list icon-grid')
    list.dataset.scroll = 'recipes'
    const atStation = families.map(family => family.filter(index => !station || (recipes[index]!.station ?? 'bench') === station))
    const choices = arrangeFamilies(atStation.filter(family => family.length), index => !context.status(index).reason)
    const tiles = choices.map(choice => this.tile(context, choice, list))
    const empty = el('p', 'muted recipe-empty')
    list.append(...tiles.map(tile => tile.node), empty)
    const filter = () => this.filter(tiles, empty)
    const search = searchField('Rezept suchen', 'recipe-query', this.query, value => {
      this.query = value
      list.scrollTop = 0
      filter()
    })
    filter()
    view.append(search, this.lockedToggle(filter), list)
    return view
  }

  private context(session: Session): RecipeCardContext {
    const statuses = new Map<number, CraftStatus>()
    const status = (index: number) => {
      if (!statuses.has(index)) statuses.set(index, craftStatus(session.inventory, recipes[index]!, session.activeStation))
      return statuses.get(index)!
    }
    const book = this
    return { session, icon: this.icon, craft: this.craft, status, get showLocked() { return book.showLocked } }
  }

  private tile(context: RecipeCardContext, choice: RecipeChoice, list: HTMLElement): Tile {
    const { primary } = choice
    const { reason } = context.status(primary)
    const name = itemInfo(recipes[primary]!.result.id)!.name
    const node = el('div', `recipe-tile${reason ? ' locked' : ''}`)
    const make = button('', () => { if (!reason) this.craft(primary, 1) }, 'menu-icon craft-icon')
    make.dataset.focus = `craft-${primary}`
    make.setAttribute('aria-label', reason ? `${name} · ${reason}` : `${name} ${recipeActivity(recipes[primary]!).action}`)
    make.setAttribute('aria-disabled', String(Boolean(reason)))
    make.append(iconNode(recipes[primary]!.result.id, this.icon))
    const craftableMore = pocketVariants(choice, { status: context.status, showLocked: false }).length
    const badge = el('span', 'recipe-more')
    make.append(badge)
    node.append(make)
    this.hover.watch(node, make, () => recipeDetails(context, choice), list)
    const names = [primary, ...choice.variants].map(index => itemInfo(recipes[index]!.result.id)!.name)
    return { name: searchText(names.join(' ')), node, locked: Boolean(reason), badge, craftableMore,
      allMore: choice.variants.length }
  }

  /** Show the tiles matching the search and, unless locked ones show, only craftable ones; explain an empty list. */
  private filter(tiles: readonly Tile[], empty: HTMLElement) {
    this.hover.clear()
    const needle = searchText(this.query)
    const matching = tiles.filter(tile => tile.name.includes(needle))
    for (const tile of tiles) {
      tile.node.hidden = !matching.includes(tile) || (tile.locked && !this.showLocked)
      const more = this.showLocked ? tile.allMore : tile.craftableMore
      tile.badge.textContent = `+${more}`
      tile.badge.hidden = !more
    }
    const hiddenLocked = this.showLocked ? 0 : matching.filter(tile => tile.locked).length
    empty.hidden = tiles.some(tile => !tile.node.hidden)
    empty.textContent = hiddenLocked
      ? `Gerade nichts herstellbar. ${hiddenLocked} nicht machbare Rezepte sind ausgeblendet.`
      : 'Keine passenden Rezepte.'
  }

  private lockedToggle(filter: () => void) {
    const label = el('label', 'check recipe-locked-toggle')
    const input = el('input')
    input.type = 'checkbox'
    input.checked = this.showLocked
    input.dataset.focus = 'recipe-locked'
    input.addEventListener('change', () => {
      this.showLocked = input.checked
      filter()
    })
    label.append(input, ' Nicht machbare zeigen')
    return label
  }
}
