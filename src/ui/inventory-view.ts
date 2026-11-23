import { HOTBAR_SIZE } from '../game/inventory'
import type { Session } from '../game/session'
import type { ChestCommand } from '../multiplayer/protocol'
import { el, slot } from './elements'
import { ChestPanel } from './chest-view'
import { MaterialCatalog } from './material-catalog'
import { InventoryHover } from './inventory-hover'
import { RecipeBook } from './recipe-book'

interface Actions {
  choose(slot: number): void
  assign(slot: number, id: number): void
  move(from: number, to: number): void
  craft(recipe: number, amount: number): void
  chest(command: ChestCommand): void
}

export class InventoryView {
  private source: number | null = null
  private assigned = 0
  private current: string | undefined
  private readonly chest: ChestPanel
  private readonly materialsCatalog: MaterialCatalog
  private readonly hover = new InventoryHover()
  private readonly recipes: RecipeBook

  constructor(private readonly root: HTMLElement, private readonly icon: (id: number) => string, private readonly actions: Actions) {
    this.chest = new ChestPanel(icon, actions.chest)
    this.materialsCatalog = new MaterialCatalog(icon, id => actions.assign(this.assigned, id), this.hover)
    this.recipes = new RecipeBook(icon, this.hover, actions.craft)
  }

  open(session: Session) {
    this.source = null
    this.recipes.reset()
    this.assigned = session.selected
    this.current = session.id
    this.chest.reset(session.selectedId)
    this.render(session)
  }

  render(session: Session) {
    if (this.current !== session.id) return
    const focus = (document.activeElement as HTMLElement | null)?.dataset.focus
    const scroll = this.root.querySelector('.recipe-list')?.scrollTop ?? 0
    this.hover.clear()
    const chest = session.chestView
    this.root.replaceChildren(chest ? this.chest.render(session, chest, () => this.render(session))
      : session.creative ? this.materials(session) : this.supplies(session))
    const list = this.root.querySelector('.recipe-list')
    if (list) list.scrollTop = scroll
    if (focus) {
      const choices = [...this.root.querySelectorAll<HTMLElement>('[data-focus]')]
      const next = choices.find(node => node.dataset.focus === focus) ??
        choices.find(node => focus.startsWith('craft-all-') && node.dataset.focus === focus.replace('craft-all-', 'craft-'))
      next?.focus({ preventScroll: true })
    }
  }

  private materials(session: Session) {
    const view = el('div', 'material-view')
    const bar = el('div', 'slots inventory-bar')
    session.bar.forEach((id, index) => {
      const node = slot(index, id, '∞', this.icon, () => {
        this.assigned = index
        this.actions.choose(index)
      })
      node.dataset.focus = `assigned-${index}`
      node.classList.toggle('chosen', index === this.assigned)
      node.setAttribute('aria-pressed', String(index === this.assigned))
      bar.append(node)
    })
    view.append(el('p', 'muted', 'Wähle einen Platz in der Leiste und dann ein Material oder Werkzeug.'), bar)
    view.append(this.materialsCatalog.render())
    return view
  }

  private supplies(session: Session) {
    const grid = el('div', 'workshop')
    const storage = el('div', 'storage')
    storage.append(el('h3', '', 'Vorrat'), el('p', 'muted', 'Wähle einen Stapel und dann seinen Zielplatz. Gleiche Materialien werden zusammengeführt.'))
    const selections = el('div', 'slots storage-slots')
    const bag = el('div', 'slots storage-slots')
    session.inventory.slots.forEach((stack, index) => {
      const node = slot(index, stack?.id ?? 0, stack ? String(stack.count) : '', this.icon, () => {
        if (this.source === null) {
          if (session.inventory.slots[index]) this.source = index
        } else {
          const from = this.source
          this.source = null
          if (from !== index) {
            this.actions.move(from, index)
            return
          }
        }
        this.render(session)
      })
      node.dataset.focus = `stack-${index}`
      node.classList.toggle('chosen', this.source === index)
      node.setAttribute('aria-pressed', String(this.source === index))
      ;(index < HOTBAR_SIZE ? selections : bag).append(node)
    })
    storage.append(el('h4', '', 'Werkzeugleiste'), selections, el('h4', '', 'Rucksack'), bag)
    grid.append(storage, this.recipes.render(session))
    return grid
  }
}
