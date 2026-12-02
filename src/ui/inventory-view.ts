import type { Session } from '../game/session'
import type { ChestCommand } from '../multiplayer/protocol'
import { button, el, slot } from './elements'
import { ChestPanel } from './chest-view'
import { collectionChanged, inventoryPage, type InventoryPage } from './catalog-mode'
import { MaterialCatalog } from './material-catalog'
import type { BlockCollection } from './material-progress'
import { InventoryHover } from './inventory-hover'
import { furnaceControls } from './furnace-controls'
import { RecipeBook } from './recipe-book'
import { BackpackPanel } from './backpack-panel'
import { restoreScroll, scrollOffsets } from './scroll-memory'
import { TradePanel } from './trade-panel'
import type { TradeSide } from '../game/trade/trade-deal'
import type { TradeVisit } from '../game/trade/trade-visit'

interface Actions {
  choose(slot: number): void
  assign(slot: number, id: number): void
  move(from: number, to: number): void
  craft(recipe: number, amount: number): void
  lightFurnace(): void
  sort(): void
  chest(command: ChestCommand): void
  trade(side: TradeSide, item: number, count: number): void
}

export class InventoryView {
  private source: number | null = null
  private assigned = 0
  private current: string | undefined
  private readonly chest: ChestPanel
  private readonly materialsCatalog: MaterialCatalog
  private readonly blockBook: MaterialCatalog
  private blockBookOpen = false
  private page?: InventoryPage
  private readonly hover = new InventoryHover()
  private readonly recipes: RecipeBook
  private readonly backpack: BackpackPanel
  private readonly stall: TradePanel
  private visit?: TradeVisit
  private session: Session | undefined

  constructor(private readonly root: HTMLElement, private readonly icon: (id: number) => string, private readonly actions: Actions) {
    this.chest = new ChestPanel(icon, actions.chest, actions.sort)
    this.backpack = new BackpackPanel(icon, index => this.pick(index), actions.sort, 'stack')
    this.materialsCatalog = new MaterialCatalog(icon, this.hover, id => actions.assign(this.assigned, id))
    this.blockBook = new MaterialCatalog(icon, this.hover)
    this.recipes = new RecipeBook(icon, actions.craft)
    this.stall = new TradePanel(icon, actions.trade)
  }

  /** The trader whose stall the screen shows instead of the inventory, or undefined. */
  get trading() { return this.visit }

  /** Show the stall of `visit`, keep it current with newer lists, or leave it with undefined. */
  trade(visit?: TradeVisit) {
    if (visit && visit.npc !== this.visit?.npc) this.stall.reset()
    this.visit = visit
  }

  /** Mark seen and mined blocks in both catalogs and re-render an open one whose marks changed. */
  trackBlocks(collection?: BlockCollection) {
    const changed = collectionChanged(this.blockBook.tracked, collection)
    this.materialsCatalog.track(collection)
    this.blockBook.track(collection)
    if (changed && this.session && (this.page === 'materials' || this.page === 'blocks')) this.render(this.session)
  }

  open(session: Session) {
    this.source = null
    this.blockBookOpen = false
    this.recipes.reset()
    this.assigned = session.selected
    this.current = session.id
    this.chest.reset(session.selectedId)
    this.render(session)
  }

  render(session: Session) {
    if (this.current !== session.id) return
    this.session = session
    const focus = (document.activeElement as HTMLElement | null)?.dataset.focus
    const offsets = scrollOffsets(this.root)
    this.hover.clear()
    const chest = session.chestView
    this.page = inventoryPage({ chest: Boolean(chest), creative: session.creative, blockBook: this.blockBookOpen })
    const refresh = () => this.render(session)
    this.root.replaceChildren(this.visit ? this.stall.render(session, this.visit, refresh)
      : chest ? this.chest.render(session, chest, refresh)
      : this.page === 'materials' ? this.materials(session) : this.page === 'blocks' ? this.blocks(session) : this.supplies(session))
    restoreScroll(this.root, offsets)
    if (focus) this.restoreFocus(focus)
  }

  private restoreFocus(focus: string) {
    const choices = [...this.root.querySelectorAll<HTMLElement>('[data-focus]:not(:disabled)')]
    const next = choices.find(node => node.dataset.focus === focus) ??
      choices.find(node => focus === 'recipe-make-all' && node.dataset.focus === 'recipe-make') ??
      choices.find(node => (focus.startsWith('recipe-') || focus === 'furnace-light') && node.matches('.recipe-choice[aria-pressed=true]'))
    next?.focus({ preventScroll: true })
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

  /** The read-only block book of collect mode with the same sections, progress and marks as the material catalog. */
  private blocks(session: Session) {
    const view = el('div', 'material-view')
    const back = this.switchButton('Zurück zum Vorrat', false, session)
    view.append(el('p', 'muted', 'Hier siehst du, welche Blöcke du schon gesehen und im Sammelmodus abgebaut hast.'), back,
      this.blockBook.render())
    return view
  }

  private switchButton(text: string, open: boolean, session: Session) {
    const node = button(text, () => {
      this.blockBookOpen = open
      this.render(session)
    }, 'block-book-switch')
    node.dataset.focus = open ? 'open-block-book' : 'close-block-book'
    return node
  }

  private supplies(session: Session) {
    const grid = el('div', 'workshop')
    const storage = el('div', 'storage')
    storage.append(el('h3', '', 'Vorrat'), this.switchButton('Blockkunde', true, session), el('p', 'muted', 'Wähle einen Stapel und dann seinen Zielplatz. Gleiche Materialien werden zusammengeführt.'),
      this.backpack.element)
    this.backpack.update(session.inventory.slots, this.source)
    const work = el('div', 'recipe-work')
    if (session.activeStation === 'furnace') work.append(furnaceControls(session, this.icon, this.actions.lightFurnace))
    work.append(this.recipes.render(session))
    grid.append(storage, work)
    return grid
  }

  /** Select a stack, or move the selected stack onto the clicked slot; only the slot grids are refreshed. */
  private pick(index: number) {
    const session = this.session
    if (!session) return
    const from = this.source
    this.source = from === null && session.inventory.slots[index] ? index : null
    if (from !== null && from !== index) this.actions.move(from, index)
    this.backpack.update(session.inventory.slots, this.source)
  }
}
