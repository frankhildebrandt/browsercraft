import { catalog } from '../blocks/catalog'
import { itemInfo, toolCatalog } from '../items/catalog'
import { decorationById, decorationCategories, decorativeBlocks } from '../world/decorations'
import { architectureBlocks, architectureCategories, architectureStates } from '../world/architecture-blocks'
import { button, el, iconNode } from './elements'
import type { InventoryHover } from './inventory-hover'
import { searchField, searchText } from './inventory-search'

const groups = [
  { key: 'basic', name: 'Baumaterial', ids: catalog.filter(id => !decorationById.has(id) && !architectureStates.has(id)) },
  ...Object.entries(architectureCategories).map(([key, name]) => ({
    key, name, ids: architectureBlocks.filter(spec => spec.form === key).map(spec => spec.id),
  })),
  ...Object.entries(decorationCategories).map(([key, name]) => ({
    key, name, ids: decorativeBlocks.filter(spec => spec.category === key).map(spec => spec.id),
  })),
  { key: 'tools', name: 'Werkzeuge', ids: toolCatalog },
]

export class MaterialCatalog {
  private category = 'all'
  private query = ''

  constructor(private readonly icon: (id: number) => string, private readonly assign: (id: number) => void,
    private readonly hover: InventoryHover) {}

  render() {
    const view = el('div', 'material-library')
    const filters = el('div', 'material-filters')
    const results = el('div', 'material-results')
    const refresh = () => {
      this.hover.clear()
      const needle = searchText(this.query)
      const sections = []
      for (const { key, name, ids } of groups) {
        if (this.category !== 'all' && this.category !== key &&
          !(this.category === 'decor' && Object.hasOwn(decorationCategories, key))) continue
        const matched = ids.filter(id => searchText(itemInfo(id)!.name).includes(needle))
        if (!matched.length) continue
        const choices = el('div', 'catalog icon-grid')
        for (const id of matched) {
          const name = itemInfo(id)!.name
          const tile = el('div', 'material-tile')
          const node = button('', () => this.assign(id), 'material menu-icon')
          node.dataset.focus = `material-${id}`
          node.setAttribute('aria-label', name)
          node.append(iconNode(id, this.icon))
          tile.append(node)
          this.hover.watch(tile, node, () => el('span', 'material-name', name))
          choices.append(tile)
        }
        sections.push(el('h3', '', name), choices)
      }
      results.replaceChildren(...(sections.length ? sections : [el('p', 'muted', 'Keine passenden Materialien.')]))
    }
    const field = el('label', 'inventory-search')
    const select = el('select')
    select.dataset.focus = 'material-category'
    for (const [value, title] of [['all', 'Alles'], ['decor', 'Alle Dekoblöcke'],
      ...groups.map(({ key, name }) => [key, name])]) {
      const option = el('option', '', title)
      option.value = value
      select.append(option)
    }
    select.value = this.category
    select.addEventListener('change', () => { this.category = select.value; refresh() })
    field.append(el('span', '', 'Kategorie'), select)
    filters.append(searchField('Material suchen', 'material-query', this.query, value => { this.query = value; refresh() }), field)
    view.append(filters, results)
    refresh()
    return view
  }
}
