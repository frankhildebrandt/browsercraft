import { blockKinds } from '../game/achievements/block-kinds'
import { itemInfo, toolCatalog } from '../items/catalog'
import { isDecorationGroup, materialGroups } from '../world/material-groups'
import { blockMarks, blockStatus } from './block-marks'
import { button, el, iconNode } from './elements'
import type { InventoryHover } from './inventory-hover'
import { searchField, searchText } from './inventory-search'
import { collectionLabel, collectionProgress, type BlockCollection } from './material-progress'

interface Group { key: string; name: string; ids: readonly number[]; blocks: boolean }
const groups: readonly Group[] = [
  ...materialGroups.map(group => ({ ...group, blocks: true })),
  { key: 'tools', name: 'Werkzeuge', ids: toolCatalog, blocks: false },
]

export class MaterialCatalog {
  private category = 'all'
  private query = ''
  private collection?: BlockCollection

  constructor(private readonly icon: (id: number) => string, private readonly assign: (id: number) => void,
    private readonly hover: InventoryHover) {}

  /** Show which blocks the player has seen and mined; without a collection the catalog stays unmarked. */
  track(collection?: BlockCollection) {
    this.collection = collection
  }

  render() {
    const view = el('div', 'material-library')
    const filters = el('div', 'material-filters')
    const results = el('div', 'material-results')
    const refresh = () => {
      this.hover.clear()
      const needle = searchText(this.query)
      const sections = []
      for (const group of groups) {
        if (this.category !== 'all' && this.category !== group.key &&
          !(this.category === 'decor' && isDecorationGroup(group.key))) continue
        const matched = group.ids.filter(id => searchText(itemInfo(id)!.name).includes(needle))
        if (!matched.length) continue
        const choices = el('div', 'catalog icon-grid')
        for (const id of matched) choices.append(this.tile(id, group.blocks))
        sections.push(this.heading(group), choices)
      }
      results.replaceChildren(...this.overview(), ...(sections.length ? sections : [el('p', 'muted', 'Keine passenden Materialien.')]))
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

  private overview() {
    if (!this.collection) return []
    return [el('p', 'material-progress', `Alle Blöcke · ${collectionLabel(collectionProgress(blockKinds, this.collection))}`)]
  }

  private heading({ name, ids, blocks }: Group) {
    const heading = el('h3', '', name)
    if (blocks && this.collection) {
      heading.append(el('small', 'material-progress', collectionLabel(collectionProgress(ids, this.collection))))
    }
    return heading
  }

  private tile(id: number, block: boolean) {
    const name = itemInfo(id)!.name
    const collection = block ? this.collection : undefined
    const status = collection && blockStatus(id, collection)
    const tile = el('div', 'material-tile')
    const node = button('', () => this.assign(id), 'material menu-icon')
    node.dataset.focus = `material-${id}`
    node.setAttribute('aria-label', status ? `${name}, ${status}` : name)
    node.append(iconNode(id, this.icon))
    tile.append(node)
    if (collection) {
      tile.classList.toggle('unseen', !collection.seen.has(id))
      tile.append(blockMarks(id, collection))
    }
    this.hover.watch(tile, node, () => this.card(name, status))
    return tile
  }

  private card(name: string, status?: string) {
    const card = el('span', 'material-name', name)
    if (status) card.append(el('small', 'material-status', status))
    return card
  }
}
