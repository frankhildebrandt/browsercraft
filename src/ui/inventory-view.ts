import { catalog, itemInfo, toolCatalog } from '../world/blocks'
import { craftStatus, recipes } from '../game/crafting'
import { HOTBAR_SIZE } from '../game/inventory'
import type { Session } from '../game/session'
import { button, el, iconNode, slot } from './elements'

interface Actions {
  choose(slot: number): void
  assign(slot: number, id: number): void
  move(from: number, to: number): void
  craft(recipe: number, amount: number): void
}

export class InventoryView {
  private source: number | null = null
  private assigned = 0
  private current: string | undefined

  constructor(private readonly root: HTMLElement, private readonly icon: (id: number) => string, private readonly actions: Actions) {}

  open(session: Session) {
    this.source = null
    this.assigned = session.selected
    this.current = session.id
    this.render(session)
  }

  render(session: Session) {
    if (this.current !== session.id) return
    const focus = (document.activeElement as HTMLElement | null)?.dataset.focus
    const scroll = this.root.querySelector('.recipe-list')?.scrollTop ?? 0
    this.root.replaceChildren(session.mode === 'free' ? this.materials(session) : this.supplies(session))
    const list = this.root.querySelector('.recipe-list')
    if (list) list.scrollTop = scroll
    if (focus) {
      const next = [...this.root.querySelectorAll<HTMLButtonElement>('[data-focus]')].find(node => node.dataset.focus === focus)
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
    for (const [label, ids] of [['Baumaterial', catalog], ['Werkzeuge', toolCatalog]] as const) {
      const choices = el('div', 'catalog')
      for (const id of ids) {
        const node = button('', () => this.actions.assign(this.assigned, id), 'material')
        node.dataset.focus = `material-${id}`
        node.append(iconNode(id, this.icon), el('span', '', itemInfo(id)!.name))
        choices.append(node)
      }
      view.append(el('h3', '', label), choices)
    }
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
    const recipesArea = el('div', 'recipes')
    recipesArea.append(el('h3', '', 'Herstellung'), el('p', 'muted', session.hasBench
      ? 'Werkbank geöffnet. Alle Rezepte stehen zur Verfügung.'
      : 'Stelle Bretter und Stäbe von Hand her. Benutze eine platzierte Werkbank für weitere Rezepte.'))
    const list = el('div', 'recipe-list')
    for (const [index, recipe] of recipes.entries()) {
      const status = craftStatus(session.inventory, recipe, session.hasBench)
      const result = el('article', 'recipe')
      const info = el('div', 'recipe-info')
      const name = itemInfo(recipe.result.id)!.name
      info.append(el('h4', '', `${recipe.result.count} × ${name}`))
      const ingredients = el('ul', 'ingredients')
      for (const item of recipe.ingredients) {
        const have = session.inventory.count(item.id)
        const entry = el('li', have < item.count ? 'missing' : '', `${itemInfo(item.id)!.name} ${have}/${item.count}`)
        entry.title = 'Vorhanden / benötigt'
        ingredients.append(entry)
      }
      info.append(ingredients, el('p', 'recipe-status', [
        recipe.bench ? 'Werkbank' : 'Von Hand', `${status.maximum * recipe.result.count} Stück herstellbar`, status.reason,
      ].filter(Boolean).join(' · ')))
      const actions = el('div', 'recipe-actions')
      const make = button('Herstellen', () => this.actions.craft(index, 1))
      make.dataset.focus = `craft-${index}`
      make.setAttribute('aria-label', `${name} herstellen`)
      make.disabled = Boolean(status.reason)
      actions.append(make)
      if (status.maximum > 1) {
        const all = button(`Alle ×${status.maximum}`, () => this.actions.craft(index, status.maximum))
        all.dataset.focus = `craft-all-${index}`
        actions.append(all)
      }
      result.append(iconNode(recipe.result.id, this.icon), info, actions)
      list.append(result)
    }
    recipesArea.append(list)
    grid.append(storage, recipesArea)
    return grid
  }
}
