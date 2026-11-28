import { Block } from '../world/block-ids'
import { itemInfo } from '../items/catalog'
import { CHEST_SIZE } from '../game/chest-storage'
import type { ChestView } from '../game/chest-storage'
import { INVENTORY_SIZE } from '../game/inventory'
import type { Session } from '../game/session'
import type { ChestCommand } from '../multiplayer/protocol'
import { BackpackPanel } from './backpack-panel'
import { button, el, slot } from './elements'
import { SlotGrid } from './slot-grid'

interface OpenChest { session: Session; chest: ChestView; refresh: () => void }

/** Chest view: transfer index keys address the backpack first and the chest slots behind INVENTORY_SIZE. */
export class ChestPanel {
  private source: number | null = null
  private material = 0
  private open: OpenChest | undefined
  private readonly locker: SlotGrid
  private readonly pack: BackpackPanel

  constructor(private readonly icon: (id: number) => string, private readonly command: (command: ChestCommand) => void,
    sort: () => void) {
    this.locker = new SlotGrid(icon, key => this.pick(key), { first: 0, key: INVENTORY_SIZE, focus: 'chest-slot', label: 'Kiste' })
    this.pack = new BackpackPanel(icon, key => this.pick(key), sort, 'chest-slot')
  }

  reset(material: number) {
    this.source = null
    this.material = material
  }

  render(session: Session, chest: ChestView, refresh: () => void) {
    this.open = { session, chest, refresh }
    const { creative } = session
    const grid = el('div', 'workshop chest-workshop')
    const pack = el('div', 'storage')
    const container = el('div', 'storage chest-storage')
    container.append(el('h3', '', `${CHEST_SIZE} Lagerplätze`), el('p', 'muted', creative
      ? 'Wähle einen Kistenplatz und ein Material aus der Werkzeugleiste.'
      : 'Klicke auf einen Stapel und dann auf seinen Zielplatz.'), this.locker.element)
    this.locker.update(chest.slots, this.source)

    if (creative) {
      pack.append(el('h3', '', 'Werkzeugleiste'), this.materials(session, refresh))
      container.append(this.fillActions(chest))
    } else {
      this.pack.update(session.inventory.slots, this.source)
      pack.append(el('h3', '', 'Vorrat'), this.pack.element)
    }
    grid.append(pack, container)
    return grid
  }

  /** Select a stack, or transfer the selected stack onto the clicked backpack or chest slot. */
  private pick(key: number) {
    if (!this.open) return
    const { session, chest, refresh } = this.open
    const stackAt = (index: number) => index < INVENTORY_SIZE ? session.inventory.slots[index] : chest.slots[index - INVENTORY_SIZE]
    const from = this.source
    if (from !== null && from !== key && stackAt(from)) {
      this.source = null
      this.command({ type: 'chest-move', from, to: key })
    } else {
      this.source = from !== key && (stackAt(key) || session.creative) ? key : null
    }
    refresh()
  }

  private materials(session: Session, refresh: () => void) {
    const bar = el('div', 'slots storage-slots')
    session.bar.forEach((id, index) => {
      const node = slot(index, id, '∞', this.icon, () => { this.material = id; refresh() })
      node.dataset.focus = `chest-material-${index}`
      node.classList.toggle('chosen', this.material === id)
      node.setAttribute('aria-pressed', String(this.material === id))
      node.disabled = id === Block.Water
      bar.append(node)
    })
    return bar
  }

  private fillActions(chest: ChestView) {
    const chosen = this.source === null ? -1 : this.source - INVENTORY_SIZE
    const stack = chest.slots[chosen]
    const actions = el('div', 'actions chest-actions')
    const add = button('Stapel einlagern', () => this.command({ type: 'chest-fill', slot: chosen, id: this.material }))
    add.disabled = chosen < 0 || this.material === Block.Water || !itemInfo(this.material) || Boolean(stack && stack.id !== this.material)
    add.dataset.focus = 'chest-fill'
    const clear = button('Stapel leeren', () => this.command({ type: 'chest-fill', slot: chosen, id: null }))
    clear.disabled = !stack
    clear.dataset.focus = 'chest-clear'
    actions.append(add, clear)
    return actions
  }
}
