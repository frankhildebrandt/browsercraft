import { Block, Item, blocks, itemInfo, pickTier } from '../world/blocks'
import { MAX, MIN, insideIsland } from '../world/grid'
import { toolName } from '../game/interaction'
import type { InteractionSystem } from '../game/interaction'
import { MAX_HEALTH, OFFSHORE_GRACE } from '../game/offshore'
import { modeName } from '../game/session'
import type { Mode, Session } from '../game/session'
import type { Preferences } from '../save/preferences'
import type { WorldEntry } from '../save/save-record'
import type { Control } from '../game/input'
import { button, by, el, slot } from './elements'
import { Harbor } from './harbor'
import { InventoryView } from './inventory-view'
import { layout } from './layout'
import { OnlineLobby } from './online-lobby'
import type { Connect, Island } from '../multiplayer/protocol'

export type State = 'home' | 'loading' | 'playing' | 'inventory' | 'pause' | 'error' | 'harbor' | 'sailing'

interface Actions {
  create(name: string, seed: string, mode: Mode): void
  load(id: string): void
  connect(profile: Connect): void
  home(): void
  resume(control: Control): void
  save(): void
  return(): void
  inventoryClose(): void
  harborClose(): void
  sail(island: Island): void
  setting<K extends keyof Preferences>(key: K, value: Preferences[K]): void
  choose(slot: number): void
  assign(slot: number, id: number): void
  move(from: number, to: number): void
  craft(recipe: number, amount: number): void
}

const views = ['home', 'loading', 'inventory', 'pause', 'error', 'harbor', 'sailing', 'hud'] as const
type TextId = 'loading-title' | 'loading-detail' | 'pause-mode' | 'pause-title' | 'pause-detail' | 'pause-save' |
  'error-title' | 'error-detail' | 'hud-world' | 'hud-save' | 'debug-panel' | 'target-name' | 'target-extra' |
  'tutorial-counter' | 'tutorial-title' | 'tutorial-body' | 'selection-name' | 'play-hint' | 'toast' | 'offshore-text' | 'offshore-value' |
  'inventory-title' | 'inventory-context' | 'pause-room' | 'hud-room'

export class UI {
  readonly lobby: OnlineLobby
  readonly harbor: Harbor
  private readonly inventory: InventoryView
  private readonly screens: Record<(typeof views)[number], HTMLElement>
  private readonly nodes = new Map<string, HTMLElement>()
  private previousBar = ''
  private aimPosition = '50% 50%'
  private toastTimer?: number

  constructor(private readonly root: HTMLElement, private readonly icon: (id: number) => string, private readonly actions: Actions) {
    root.innerHTML = layout
    this.lobby = new OnlineLobby(actions.connect)
    this.harbor = new Harbor(actions.sail, actions.harborClose)
    this.screens = Object.fromEntries(views.map(view => [view, by(view)])) as typeof this.screens
    this.inventory = new InventoryView(this.node('inventory-content'), icon, actions)
    const form = by<HTMLFormElement>('new-world')
    form.addEventListener('submit', event => {
      event.preventDefault()
      const fields = new FormData(form)
      actions.create(String(fields.get('worldName')).trim(), String(fields.get('worldSeed')).trim(),
        fields.get('mode') === 'collect' ? 'collect' : 'free')
    })
    root.querySelectorAll<HTMLElement>('[data-home]').forEach(node => node.addEventListener('click', actions.home))
    root.querySelectorAll<HTMLElement>('[data-resume]').forEach(node => node.addEventListener('click', () => {
      actions.resume(node.dataset.resume === 'drag' ? 'drag' : 'lock')
    }))
    this.node('save').addEventListener('click', actions.save)
    this.node('return').addEventListener('click', actions.return)
    this.node('close-inventory').addEventListener('click', actions.inventoryClose)
    this.node('reload').addEventListener('click', () => location.reload())
    for (const key of ['sensitivity', 'distance', 'volume'] as const) {
      this.node(key).addEventListener('input', event => actions.setting(key, (event.target as HTMLInputElement).valueAsNumber))
    }
    for (const key of ['muted', 'tutorial', 'debug'] as const) {
      this.node(key).addEventListener('change', event => actions.setting(key, (event.target as HTMLInputElement).checked))
    }
    this.node('quality').addEventListener('change', event =>
      actions.setting('quality', (event.target as HTMLSelectElement).value === 'reduced' ? 'reduced' : 'normal'))
    this.node('view').addEventListener('change', event =>
      actions.setting('view', (event.target as HTMLSelectElement).value === 'third' ? 'third' : 'first'))
    this.node('device-hint').hidden = matchMedia('(any-pointer: fine)').matches
  }

  state(state: State, focus = true) {
    const visible = state === 'playing' ? 'hud' : state
    for (const view of views) this.screens[view].hidden = view !== visible
    this.root.dataset.state = state
    if (focus && state !== 'playing') this.screens[visible].querySelector<HTMLElement>('h1,h2')?.focus({ preventScroll: true })
    this.node('toast').hidden = true
  }

  worlds(entries: WorldEntry[], warning: string) {
    const list = this.node('worlds')
    list.replaceChildren()
    for (const [index, world] of entries.entries()) {
      const card = el('div', 'world-entry')
      const details = el('div')
      details.append(el('strong', '', world.name),
        el('small', '', `${modeName(world.mode)} · ${world.unsaved ? 'Nur in dieser Sitzung' : world.seed}`))
      const play = button(index === 0 ? 'Fortsetzen' : 'Öffnen', () => this.actions.load(world.id), 'world-play')
      play.setAttribute('aria-label', `${play.textContent} · ${world.name}`)
      card.append(details, play)
      list.append(card)
    }
    if (!entries.length) list.append(el('p', 'empty-worlds', 'Deine Welten erscheinen hier.'))
    const storage = this.node('storage-warning')
    storage.textContent = warning
    storage.hidden = !warning
  }

  loading(title: string, detail: string) {
    this.set('loading-title', title)
    this.set('loading-detail', detail)
  }

  room(code?: string, count = 0, mode: Mode = 'free') {
    const label = code ? `Raum ${code} · ${mode === 'collect' ? 'Survival' : 'Freies Bauen'} · ${count}/8` : ''
    for (const id of ['pause-room', 'hud-room'] as const) {
      this.set(id, label)
      this.node(id).hidden = !code
    }
    this.node('save').hidden = Boolean(code)
  }

  pause(session: Session, title: string, detail: string, control: Control, pointerAvailable: boolean) {
    this.set('pause-mode', `${session.name} · ${modeName(session.mode)}`)
    this.set('pause-title', title)
    this.set('pause-detail', detail)
    const main = this.screens.pause.querySelector<HTMLButtonElement>('.primary')!
    const alternate = this.screens.pause.querySelector<HTMLButtonElement>('[data-resume]:not(.primary)')!
    main.dataset.resume = control
    alternate.dataset.resume = control === 'lock' ? 'drag' : 'lock'
    alternate.textContent = control === 'lock' ? 'Mit Ziehen spielen' : 'Maus fangen'
    alternate.hidden = control === 'drag' && !pointerAvailable
  }

  error(detail: string, home: boolean) {
    this.set('error-detail', detail)
    this.screens.error.querySelector<HTMLElement>('[data-home]')!.hidden = !home
    this.state('error')
  }

  showInventory(session: Session, control: Control) {
    this.set('inventory-context', session.mode === 'free' ? 'Freies Bauen' : session.hasBench ? 'Werkbank' : 'Sammelmodus')
    this.set('inventory-title', session.mode === 'free' ? 'Materialien & Werkzeuge' : 'Inventar & Herstellung')
    this.node('continue-inventory').dataset.resume = control
    this.inventory.open(session)
    this.state('inventory')
  }

  updateInventory(session: Session) {
    if (session.mode === 'collect') this.set('inventory-context', session.hasBench ? 'Werkbank' : 'Sammelmodus')
    this.inventory.render(session)
  }

  preferences(preferences: Preferences) {
    for (const key of ['sensitivity', 'distance', 'volume', 'quality', 'view'] as const) {
      const input = this.node<HTMLInputElement>(key)
      const value = String(preferences[key])
      if (input.value !== value) input.value = value
    }
    for (const key of ['muted', 'tutorial', 'debug'] as const) this.node<HTMLInputElement>(key).checked = preferences[key]
    this.node('sensitivity-out').textContent = `${Math.round(preferences.sensitivity * 100)} %`
    this.node('distance-out').textContent = `${preferences.distance} Chunks`
    this.node('volume-out').textContent = `${Math.round(preferences.volume * 100)} %`
    this.node('debug-panel').hidden = !preferences.debug
  }

  saving(status: string, failed = false) {
    this.set('pause-save', status)
    this.set('hud-save', status)
    this.node('pause-save').classList.toggle('warning', failed)
    this.node('hud-save').classList.toggle('warning', failed)
    this.node<HTMLButtonElement>('save').disabled = status === 'Speichert …'
  }

  feedback(message: string) {
    window.clearTimeout(this.toastTimer)
    this.set('toast', message)
    this.node('toast').hidden = false
    this.toastTimer = window.setTimeout(() => { this.node('toast').hidden = true }, 2400)
  }

  debug(text: string) {
    this.set('debug-panel', text)
  }

  aimAt([x, y]: readonly [number, number] = [50, 50]) {
    const left = `${Math.round(x * 10) / 10}%`
    const top = `${Math.round(y * 10) / 10}%`
    const position = `${left} ${top}`
    if (position === this.aimPosition) return
    this.aimPosition = position
    const { style } = this.screens.hud
    style.setProperty('--aim-x', left)
    style.setProperty('--aim-y', top)
  }

  hud(session: Session, interaction: InteractionSystem, control: Control, tutorial: boolean) {
    const free = session.mode === 'free'
    const stacks = free ? session.bar.map(id => ({ id, count: 0 })) : session.inventory.slots.slice(0, 8)
    const signature = JSON.stringify([session.id, session.selected, stacks])
    if (signature !== this.previousBar) {
      this.previousBar = signature
      const hotbar = this.node('hotbar')
      hotbar.replaceChildren(...stacks.map((stack, index) => {
        const cell = slot(index, stack?.id ?? 0, stack ? free ? '∞' : String(stack.count) : '', this.icon)
        cell.classList.toggle('chosen', session.selected === index)
        return cell
      }))
    }
    const [x, , z] = session.player.pose.position
    const outside = !insideIsland(x, z)
    const movement = session.player.flying ? ' · Flug' : session.player.swimming ? ' · Schwimmen' : ''
    this.set('hud-world', session.name + (outside ? ' · Offenes Meer' : '') + movement)
    const selected = stacks[session.selected]
    this.set('selection-name', selected ? `${itemInfo(selected.id)!.name} · ${free ? '∞' : selected.count}` : 'Hand')
    const edge = !outside && Math.min(x - MIN, z - MIN, MAX + 1 - x, MAX + 1 - z) < .8
    const hint = control === 'lock' ? 'Links abbauen · Rechts bauen · E Inventar · Esc Pause'
      : 'Ziehen zum Umsehen · J abbauen · K bauen · E Inventar · Esc Pause'
    this.set('play-hint', edge ? `Baugrenze · ${hint} · V Kamera` : `${hint} · V Kamera`)
    const { health, exposure } = session.offshore
    const exposeHealth = !free && (outside || health < MAX_HEALTH)
    this.node('offshore-warning').hidden = !exposeHealth
    if (exposeHealth) {
      this.set('offshore-text', !outside ? 'Du erholst dich'
        : exposure >= OFFSHORE_GRACE ? 'Offenes Meer · Du verlierst Leben' : 'Offenes Meer · Kehre zur Küste zurück')
      this.node<HTMLProgressElement>('offshore-health').value = health
      this.set('offshore-value', `${Math.ceil(health)} %`)
    }
    const hit = interaction.hit
    this.node('target-tag').hidden = !hit
    if (hit) {
      const block = blocks[hit.block]
      this.set('target-name', block.name)
      let detail = ''
      const use = control === 'lock' ? 'Rechtsklick' : 'K'
      const burning = session.fire.has(hit.cell)
      if (hit.block === Block.Water) detail = control === 'lock' ? 'Links entfernen' : 'J zum Entfernen'
      else if (!Number.isFinite(block.hardness)) detail = 'Fest'
      else if (session.selectedId === Item.Firestarter) {
        detail = hit.block === Block.Campfire && burning ? `Strg + ${use} zum Löschen` : interaction.placement || `${use} zum Entzünden`
      }
      else if (hit.block === Block.Campfire && !selected) detail = burning ? `${use} zum Löschen` : 'Mit Feueranzünder entzünden'
      else if (!free && pickTier(session.selectedId) < block.tier) detail = `Braucht ${toolName(block.tier)}`
      else if (!free && hit.block === Block.Bench) detail = control === 'lock' ? 'Rechtsklick zum Benutzen' : 'K zum Benutzen'
      else if (session.selectedId === Item.Hoe) detail = interaction.placement || `${use} zum Hacken`
      else if (burning) detail = 'Brennt'
      else if (interaction.placement && selected && itemInfo(selected.id)?.block !== undefined) detail = interaction.placement
      this.set('target-extra', detail)
      const progress = this.node<HTMLProgressElement>('mine-progress')
      progress.hidden = interaction.progress <= 0
      progress.value = interaction.progress
    }
    this.tutorial(session, control, tutorial)
  }

  private tutorial(session: Session, control: Control, enabled: boolean) {
    this.node('tutorial-card').hidden = !enabled || session.tutorial >= 5
    if (!enabled || session.tutorial >= 5) return
    const mine = control === 'lock' ? 'die linke Maustaste' : 'J'
    const place = control === 'lock' ? 'Rechtsklick' : 'K'
    const steps = [
      ['Erkunde die Lichtung', 'Lauf mit W, A, S und D ein paar Schritte.'],
      ['Baue einen Block ab', `Visiere einen Block an und halte ${mine}.`],
      ['Setze einen Block', `Wähle einen Baublock mit 1–8 und platziere ihn mit ${place}.`],
      ['Öffne dein Inventar', 'Drücke E, um Materialien und Rezepte zu sehen.'],
      session.mode === 'collect' ? ['Stelle Bretter her', 'Sammle mit der Hand einen Holzstamm. Wähle im Inventar das Bretter-Rezept.']
        : ['Wähle dein Material', 'Weise im Materialkatalog einen neuen Baublock der Leiste zu.'],
    ]
    const [title, body] = steps[session.tutorial]
    this.set('tutorial-counter', `Einführung · ${session.tutorial + 1} / 5`)
    this.set('tutorial-title', title)
    this.set('tutorial-body', body)
  }

  private node<T extends HTMLElement = HTMLElement>(id: string): T {
    let node = this.nodes.get(id)
    if (!node) {
      node = by(id)
      this.nodes.set(id, node)
    }
    return node as T
  }

  private set(id: TextId, text: string) {
    const node = this.node(id)
    if (node.textContent !== text) node.textContent = text
  }
}
