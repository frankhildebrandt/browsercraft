import { avatarName } from '../characters/appearance'
import type { Avatar } from '../characters/appearance'
import { CharacterEditor } from './character-editor'
import { stationLabel } from '../game/crafting'
import { modeName } from '../game/session'
import type { Mode, Session } from '../game/session'
import type { Preferences } from '../save/preferences'
import type { WorldEntry } from '../save/save-record'
import { biomeName } from '../world/biomes'
import { SIZE } from '../world/grid'
import { readLodQuality } from '../world/lod-quality'
import type { Control } from '../game/input'
import { GameHud } from './game-hud'
import { ElementCache } from './element-cache'
import { button, by, el } from './elements'
import { Harbor } from './harbor'
import { InventoryView } from './inventory-view'
import { layout } from './layout'
import { OnlineLobby } from './online-lobby'
import type { ChestCommand, Connect, Destination } from '../multiplayer/protocol'
import type { ChartPoint } from '../world/sea-chart'
import type { IslandAdminCommand } from '../world/island-admin'
import { IslandAdminView } from './island-admin'
import { IslandMap } from './island-map'
import { AchievementBook } from './achievement-view'
import { connectDiagnostics } from './diagnostics'

export type State = 'home' | 'loading' | 'playing' | 'inventory' | 'pause' | 'admin' | 'error' | 'harbor' | 'island-map' | 'sailing' | 'character-editor' | 'achievements'

export type CharacterTarget = 'local' | 'lobby' | 'game'

interface Actions {
  characterOpen(target: CharacterTarget): void
  characterClose(): void
  characterApply(avatar: Avatar): void
  achievementsOpen(): void
  achievementsClose(): void
  achievementChime(tier: 1 | 2 | 3): void
  create(name: string, seed: string, mode: Mode): void
  load(id: string): void
  connect(profile: Connect): void
  home(): void
  resume(control: Control): void
  fullscreen(): void
  releaseMouse(): void
  adminOpen(): void
  adminClose(): void
  administer(command: IslandAdminCommand): void
  save(): void
  return(): void
  inventoryClose(): void
  harborClose(): void
  islandMapClose(): void
  applyUpdate(): void
  sail(destination: Destination, origin: ChartPoint): void
  skipVoyage(): void
  setting<K extends keyof Preferences>(key: K, value: Preferences[K]): void
  choose(slot: number): void
  assign(slot: number, id: number): void
  move(from: number, to: number): void
  craft(recipe: number, amount: number): void
  chest(command: ChestCommand): void
  diagnostics(): string
}

const views = ['home', 'loading', 'inventory', 'pause', 'admin', 'error', 'harbor', 'island-map', 'sailing', 'character-editor', 'achievements', 'hud'] as const

export class UI {
  readonly character: CharacterEditor
  readonly achievements: AchievementBook
  readonly lobby: OnlineLobby
  readonly harbor: Harbor
  readonly islandMap: IslandMap
  readonly admin: IslandAdminView
  private readonly inventory: InventoryView
  private readonly screens: Record<(typeof views)[number], HTMLElement>
  private readonly dom = new ElementCache()
  readonly hud: GameHud
  private toastTimer?: number

  constructor(private readonly root: HTMLElement, icon: (id: number) => string, private readonly actions: Actions, avatar: Avatar) {
    root.innerHTML = layout
    connectDiagnostics(root, actions.diagnostics)
    this.hud = new GameHud(this.dom, icon)
    this.lobby = new OnlineLobby(actions.connect, avatar)
    this.character = new CharacterEditor(actions.characterClose, actions.characterApply)
    this.achievements = new AchievementBook(actions.achievementsClose, actions.achievementChime)
    root.querySelectorAll('[data-achievements]').forEach(node => node.addEventListener('click', actions.achievementsOpen))
    this.localAvatar(avatar)
    root.querySelectorAll<HTMLElement>('[data-character]').forEach(node => node.addEventListener('click', () =>
      actions.characterOpen(node.dataset.character as CharacterTarget)))
    this.harbor = new Harbor(actions.sail, actions.harborClose, actions.skipVoyage)
    this.islandMap = new IslandMap(actions.islandMapClose)
    this.admin = new IslandAdminView(actions.administer, actions.adminClose)
    this.screens = Object.fromEntries(views.map(view => [view, by(view)])) as typeof this.screens
    this.inventory = new InventoryView(this.dom.get('inventory-content'), icon, actions)
    const form = by<HTMLFormElement>('new-world')
    form.addEventListener('submit', event => {
      event.preventDefault()
      const fields = new FormData(form)
      actions.create(String(fields.get('worldName')).trim(), String(fields.get('worldSeed')).trim(),
        fields.get('mode') === 'collect' ? 'collect' : 'free')
    })
    root.querySelectorAll<HTMLElement>('[data-home]').forEach(node => node.addEventListener('click', actions.home))
    root.querySelectorAll('[data-apply-update]').forEach(node => node.addEventListener('click', actions.applyUpdate))
    root.querySelectorAll<HTMLElement>('[data-resume]').forEach(node => node.addEventListener('click', () => {
      actions.resume(node.dataset.resume === 'drag' ? 'drag' : 'lock')
    }))
    this.dom.get('save').addEventListener('click', actions.save)
    this.dom.get('fullscreen-resume').addEventListener('click', actions.fullscreen)
    this.dom.get('release-mouse').addEventListener('click', actions.releaseMouse)
    this.dom.get('open-admin').addEventListener('click', actions.adminOpen)
    this.dom.get('return').addEventListener('click', actions.return)
    this.dom.get('close-inventory').addEventListener('click', actions.inventoryClose)
    this.dom.get('reload').addEventListener('click', () => location.reload())
    for (const key of ['sensitivity', 'distance', 'volume'] as const) {
      this.dom.get(key).addEventListener('input', event => actions.setting(key, (event.target as HTMLInputElement).valueAsNumber))
    }
    for (const key of ['muted', 'tutorial', 'debug'] as const) {
      this.dom.get(key).addEventListener('change', event => actions.setting(key, (event.target as HTMLInputElement).checked))
    }
    this.dom.get('quality').addEventListener('change', event =>
      actions.setting('quality', (event.target as HTMLSelectElement).value === 'reduced' ? 'reduced' : 'normal'))
    this.dom.get('lodQuality').addEventListener('change', event =>
      actions.setting('lodQuality', readLodQuality((event.target as HTMLSelectElement).value)))
    this.dom.get('view').addEventListener('change', event =>
      actions.setting('view', (event.target as HTMLSelectElement).value === 'third' ? 'third' : 'first'))
    this.dom.get('device-hint').hidden = matchMedia('(any-pointer: fine)').matches
  }

  state(state: State, focus = true) {
    const visible = state === 'playing' ? 'hud' : state
    if (state !== 'character-editor' && !this.screens['character-editor'].hidden) this.character.hide()
    for (const view of views) this.screens[view].hidden = view !== visible
    this.root.dataset.state = state
    if (focus && state !== 'playing') this.screens[visible].querySelector<HTMLElement>('h1,h2')?.focus({ preventScroll: true })
    this.dom.get('toast').hidden = true
  }

  localAvatar(avatar: Avatar) {
    by('local-character-name').textContent = avatarName(avatar)
    this.lobby.setAvatar(avatar, false)
  }

  homePreparing(preparing: boolean) { this.screens.home.toggleAttribute('data-preparing', preparing) }

  worlds(entries: WorldEntry[], warning: string) {
    const list = this.dom.get('worlds')
    list.replaceChildren()
    for (const [index, world] of entries.entries()) {
      const card = el('div', 'world-entry')
      const details = el('div')
      details.append(el('strong', '', world.name),
        el('small', '', `${modeName(world.mode)} · ${world.biome ? biomeName(world.biome) + ' · ' : ''}${world.unsaved ? 'Nur in dieser Sitzung' : world.seed}`))
      const play = button(index === 0 ? 'Fortsetzen' : 'Öffnen', () => this.actions.load(world.id), 'world-play')
      play.setAttribute('aria-label', `${play.textContent} · ${world.name}`)
      card.append(details, play)
      list.append(card)
    }
    if (!entries.length) list.append(el('p', 'empty-worlds', 'Deine Welten erscheinen hier.'))
    const storage = this.dom.get('storage-warning')
    storage.textContent = warning
    storage.hidden = !warning
  }

  loading(title: string, detail: string) {
    this.loadingLandscape(false)
    this.dom.text('loading-title', title)
    this.dom.text('loading-detail', detail)
  }

  loadingLandscape(visible: boolean) { this.screens.loading.toggleAttribute('data-landscape', visible) }

  release(available: boolean, applying = false) {
    this.dom.get('hud-update').hidden = !available
    this.root.querySelectorAll<HTMLButtonElement>('[data-apply-update]').forEach(node => {
      node.hidden = !available
      node.disabled = applying
    })
  }

  network(message = '') {
    for (const id of ['hud-network', 'pause-network', 'inventory-network']) {
      const node = this.dom.get(id)
      node.textContent = message
      node.hidden = !message
    }
  }

  room(code?: string, count = 0, mode: Mode = 'free') {
    const label = code ? `Raum ${code} · ${mode === 'collect' ? 'Survival' : 'Freies Bauen'} · ${count}/8` : ''
    for (const id of ['pause-room', 'hud-room'] as const) {
      this.dom.text(id, label)
      this.dom.get(id).hidden = !code
    }
    this.dom.get('save').hidden = Boolean(code)
  }

  adminAccess(admin: boolean) {
    this.dom.get('open-admin').hidden = !admin
  }

  pause(session: Session, avatar: Avatar, title: string, detail: string, control: Control, pointerAvailable: boolean,
    pointerHeld: boolean, fullscreenAvailable: boolean, admin: boolean) {
    this.dom.text('pause-mode', `${session.name} · ${biomeName(session.world.terrain.biome)} · ${session.temporaryCreative ? 'Temporäres Creative' : modeName(session.mode)}`)
    this.dom.text('pause-title', title)
    this.dom.text('pause-character-name', avatarName(avatar))
    this.dom.text('pause-detail', pointerHeld ? 'Esc setzt das Spiel mit Mausfang fort. Mit Tab wählst du eine Menüaktion.' : detail)
    this.dom.get('fullscreen-resume').hidden = !fullscreenAvailable || pointerHeld
    this.dom.get('release-mouse').hidden = !pointerHeld
    this.adminAccess(admin)
    const main = this.screens.pause.querySelector<HTMLButtonElement>('.primary')!
    const alternate = this.screens.pause.querySelector<HTMLButtonElement>('[data-resume]:not(.primary)')!
    main.dataset.resume = control
    alternate.dataset.resume = control === 'lock' ? 'drag' : 'lock'
    alternate.textContent = control === 'lock' ? 'Mit Ziehen spielen' : 'Maus fangen'
    alternate.hidden = control === 'drag' && !pointerAvailable
  }

  pointerReleased(fullscreenAvailable: boolean) {
    if (this.dom.get('release-mouse').hidden) return
    this.pointerRequired(fullscreenAvailable)
  }

  pointerRequired(fullscreenAvailable: boolean, detail = 'Drücke Enter oder klicke auf Fortsetzen, um die Maus zu fangen.') {
    this.dom.get('release-mouse').hidden = true
    this.dom.get('fullscreen-resume').hidden = !fullscreenAvailable
    this.dom.text('pause-detail', detail)
    this.screens.pause.querySelector<HTMLButtonElement>('.primary')?.focus({ preventScroll: true })
  }

  error(detail: string, home: boolean) {
    this.dom.text('error-detail', detail)
    this.screens.error.querySelector<HTMLElement>('[data-home]')!.hidden = !home
    this.state('error')
  }

  showInventory(session: Session, control: Control) {
    this.inventoryHeading(session)
    this.dom.get('continue-inventory').dataset.resume = control
    this.inventory.open(session)
    this.state('inventory')
  }

  updateInventory(session: Session) {
    this.inventoryHeading(session)
    this.inventory.render(session)
  }

  private inventoryHeading(session: Session) {
    const free = session.creative
    const station = session.activeStation
    this.dom.text('inventory-context', station ? stationLabel[station] : free ? 'Freies Bauen' : 'Sammelmodus')
    this.dom.text('inventory-title', session.chestView ? 'Kiste' : free ? 'Materialien & Werkzeuge' : 'Inventar & Herstellung')
  }

  preferences(preferences: Preferences) {
    for (const key of ['sensitivity', 'distance', 'volume', 'quality', 'lodQuality', 'view'] as const) {
      const input = this.dom.get<HTMLInputElement>(key)
      const value = String(preferences[key])
      if (input.value !== value) input.value = value
    }
    for (const key of ['muted', 'tutorial', 'debug'] as const) this.dom.get<HTMLInputElement>(key).checked = preferences[key]
    this.dom.get('sensitivity-out').textContent = `${Math.round(preferences.sensitivity * 100)} %`
    this.dom.get('distance-out').textContent = `${preferences.distance * SIZE} m`
    this.dom.get('volume-out').textContent = `${Math.round(preferences.volume * 100)} %`
    this.dom.get('debug-panel').hidden = !preferences.debug
  }

  saving(status: string, failed = false) {
    this.dom.text('pause-save', status)
    this.dom.text('hud-save', status)
    this.dom.get('pause-save').classList.toggle('warning', failed)
    this.dom.get('hud-save').classList.toggle('warning', failed)
    this.dom.get<HTMLButtonElement>('save').disabled = status === 'Speichert …'
  }

  feedback(message: string) {
    window.clearTimeout(this.toastTimer)
    this.dom.text('toast', message)
    this.dom.get('toast').hidden = false
    this.toastTimer = window.setTimeout(() => { this.dom.get('toast').hidden = true }, 2400)
  }
}
