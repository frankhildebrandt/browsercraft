import { Block } from '../world/block-ids'
import { itemInfo } from '../items/catalog'
import type { ChestView } from '../game/chest-storage'
import { HOTBAR_SIZE, INVENTORY_SIZE } from '../game/inventory'
import type { Stack } from '../game/inventory'
import type { Session } from '../game/session'
import type { ChestCommand } from '../multiplayer/protocol'
import { button, el, slot } from './elements'

export class ChestPanel {
  private source: number | null = null
  private material = 0

  constructor(private readonly icon: (id: number) => string, private readonly command: (command: ChestCommand) => void) {}

  reset(material: number) {
    this.source = null
    this.material = material
  }

  render(session: Session, chest: ChestView, refresh: () => void) {
    const { creative } = session
    const grid = el('div', 'workshop chest-workshop')
    const pack = el('div', 'storage')
    const container = el('div', 'storage chest-storage')
    const locker = el('div', 'slots storage-slots')
    container.append(el('h3', '', '24 Lagerplätze'), el('p', 'muted', creative
      ? 'Wähle einen Kistenplatz und ein Material aus der Werkzeugleiste.'
      : 'Klicke auf einen Stapel und dann auf seinen Zielplatz.'), locker)

    const pick = (index: number, stack: Stack | null) => {
      const from = this.source
      const selected = from === null ? null : from < INVENTORY_SIZE ? session.inventory.slots[from] : chest.slots[from - INVENTORY_SIZE]
      if (from !== null && from !== index && selected) {
        this.source = null
        this.command({ type: 'chest-move', from, to: index })
      } else {
        this.source = from !== index && (stack || creative) ? index : null
      }
      refresh()
    }
    const addSlot = (parent: HTMLElement, stack: Stack | null, index: number, offset: number, label: string) => {
      const key = offset + index
      const node = slot(index, stack?.id ?? Block.Air, stack ? String(stack.count) : '', this.icon, () => pick(key, stack))
      node.dataset.focus = `chest-slot-${key}`
      node.classList.toggle('chosen', this.source === key)
      node.setAttribute('aria-pressed', String(this.source === key))
      node.setAttribute('aria-label', `${label} · ${node.title}`)
      parent.append(node)
    }
    chest.slots.forEach((stack, index) => addSlot(locker, stack, index, INVENTORY_SIZE, 'Kiste'))

    if (creative) {
      const bar = el('div', 'slots storage-slots')
      session.bar.forEach((id, index) => {
        const node = slot(index, id, '∞', this.icon, () => { this.material = id; refresh() })
        node.dataset.focus = `chest-material-${index}`
        node.classList.toggle('chosen', this.material === id)
        node.setAttribute('aria-pressed', String(this.material === id))
        node.disabled = id === Block.Water
        bar.append(node)
      })
      pack.append(el('h3', '', 'Werkzeugleiste'), bar)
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
      container.append(actions)
    } else {
      const bar = el('div', 'slots storage-slots')
      const bag = el('div', 'slots storage-slots')
      session.inventory.slots.forEach((stack, index) =>
        addSlot(index < HOTBAR_SIZE ? bar : bag, stack, index, 0, index < HOTBAR_SIZE ? 'Werkzeugleiste' : 'Rucksack'))
      pack.append(el('h3', '', 'Vorrat'), el('h4', '', 'Werkzeugleiste'), bar, el('h4', '', 'Rucksack'), bag)
    }
    grid.append(pack, container)
    return grid
  }
}
