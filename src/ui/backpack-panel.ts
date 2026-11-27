import { HOTBAR_SIZE, INVENTORY_SIZE } from '../game/inventory'
import type { Slots } from '../game/inventory'
import { button, el } from './elements'
import { SlotGrid } from './slot-grid'

const BACKPACK_SIZE = INVENTORY_SIZE - HOTBAR_SIZE

/**
 * Fixed hotbar above a scrollable backpack with a sort button. The grids persist between updates, so a selection
 * made at the top of the backpack can be dropped on a slot further down after scrolling.
 */
export class BackpackPanel {
  readonly element = el('div', 'backpack')
  private readonly hotbar: SlotGrid
  private readonly backpack: SlotGrid
  private readonly usage = el('span', 'backpack-usage muted')

  /** `focus` prefixes the slot keys, `pick` receives the inventory index of a clicked slot. */
  constructor(icon: (id: number) => string, pick: (index: number) => void, sort: () => void, focus: string) {
    this.hotbar = new SlotGrid(icon, pick, { first: 0, key: 0, focus, label: 'Werkzeugleiste' })
    this.backpack = new SlotGrid(icon, pick, { className: 'backpack-slots', first: HOTBAR_SIZE, key: HOTBAR_SIZE, focus, label: 'Rucksack' })
    this.backpack.element.dataset.scroll = `${focus}-backpack`
    const sorter = button('Sortieren', sort, 'backpack-sort')
    sorter.dataset.focus = `${focus}-sort`
    sorter.title = 'Rucksack zusammenfassen und sortieren · die Werkzeugleiste bleibt unverändert'
    const head = el('div', 'backpack-head')
    head.append(el('h4', '', 'Rucksack'), this.usage, sorter)
    this.element.append(el('h4', '', 'Werkzeugleiste'), this.hotbar.element, head, this.backpack.element)
  }

  /** Show the slots; `chosen` is the selected inventory index or null. */
  update(slots: Slots, chosen: number | null) {
    this.hotbar.update(slots.slice(0, HOTBAR_SIZE), chosen)
    const backpack = slots.slice(HOTBAR_SIZE)
    this.backpack.update(backpack, chosen)
    this.usage.textContent = `${backpack.filter(Boolean).length} / ${BACKPACK_SIZE} belegt`
  }
}
