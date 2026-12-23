import { avatarName } from '../characters/appearance'
import type { Avatar } from '../characters/appearance'
import { CharacterEditor } from './character-editor'
import { stationLabel } from '../game/crafting'
import { modeName } from '../game/session'
import type { Mode, Session } from '../game/session'
import type { Preferences } from '../save/preferences'
import { biomeName } from '../world/biomes'
import type { Control } from '../game/input'
import { GameHud } from './game-hud'
import { ElementCache } from './element-cache'
import { by } from './elements'
import { Harbor } from './harbor'
import { InventoryView } from './inventory-view'
import { blockCollection } from './material-progress'
import type { AchievementData } from '../game/achievements/journal'
import { layout } from './layout'
import { OnlineLobby } from './online-lobby'
import { ROOM_SIZE } from '../multiplayer/protocol'
import type { ChestCommand, Connect, TravelDestination } from '../multiplayer/protocol'
import type { ChartPoint } from '../world/sea-chart'
import type { IslandAdminCommand } from '../world/island-admin'
import { IslandAdminView } from './island-admin'
import { IslandMap } from './island-map'
import { IslandMapSource } from './island-map-source'
import { Minimap } from './minimap'
import { AchievementBook } from './achievement-view'
import { connectDiagnostics } from './diagnostics'
import { PauseSettings } from './pause-settings'
import { TalerDisplay } from './taler-display'
import { highResolution, textureQualities, type GraphicsSettings, type TextureQuality } from '../render/graphics-quality'
import type { BlockSurfaceDetail } from '../render/block-surface-detail'
import type { TradeSide } from '../game/trade/trade-deal'
import type { TradeVisit } from '../game/trade/trade-visit'
import type { DialogueEntry } from '../game/dialogue/dialogue-entries'
import { DialoguePanel } from './dialogue-panel'
import { QuestTracker } from './quest-tracker'
import { ClassSheet } from './class-sheet'
import { CombatHud } from './combat-hud'
import { DefeatVeil } from './defeat-veil'
import type { ClassId } from '../game/combat/classes'

export type State = 'home' | 'loading' | 'playing' | 'inventory' | 'pause' | 'admin' | 'error' | 'harbor' | 'island-map' | 'sailing' |
  'character-editor' | 'achievements' | 'dialogue' | 'classes'

export type CharacterTarget = 'lobby' | 'game'

interface Actions {
  characterOpen(target: CharacterTarget): void
  characterClose(): void
  characterApply(avatar: Avatar): void
  achievementsOpen(): void
  achievementsClose(): void
  achievementChime(tier: 1 | 2 | 3): void
  classesOpen(): void
  classesClose(): void
  classChoose(id: ClassId): void
  connect(profile: Connect): void
  retryConnection(): void
  home(): void
  resume(control: Control): void
  fullscreen(): void
  releaseMouse(): void
  adminOpen(): void
  adminClose(): void
  administer(command: IslandAdminCommand): void
  return(): void
  inventoryClose(): void
  harborClose(): void
  islandMapOpen(): void
  islandMapClose(): void
  applyUpdate(): void
  sail(destination: TravelDestination, origin?: ChartPoint): void
  skipVoyage(): void
  setting<K extends keyof Preferences>(key: K, value: Preferences[K]): void
  graphicsPreset(index: number): void
  graphicsOptimal(): void
  renderSize(settings: GraphicsSettings): [number, number]
  choose(slot: number): void
  assign(slot: number, id: number): void
  move(from: number, to: number): void
  craft(recipe: number, amount: number): void
  lightFurnace(): void
  sort(): void
  chest(command: ChestCommand): void
  trade(side: TradeSide, item: number, count: number): void
  dialogueChoose(entry: DialogueEntry): void
  diagnostics(): string
}

const views = ['home', 'loading', 'inventory', 'pause', 'admin', 'error', 'harbor', 'island-map', 'sailing', 'character-editor', 'achievements',
  'dialogue', 'classes', 'hud'] as const

export class UI {
  readonly character: CharacterEditor
  readonly achievements: AchievementBook
  readonly lobby: OnlineLobby
  readonly harbor: Harbor
  readonly islandMap: IslandMap
  readonly minimap: Minimap
  private readonly mapSource = new IslandMapSource()
  readonly admin: IslandAdminView
  readonly taler = new TalerDisplay()
  readonly dialogue: DialoguePanel
  readonly quests: QuestTracker
  readonly classes: ClassSheet
  readonly combat: CombatHud
  readonly defeat: DefeatVeil
  private readonly inventory: InventoryView
  private readonly screens: Record<(typeof views)[number], HTMLElement>
  private readonly dom = new ElementCache()
  private readonly settings: PauseSettings
  readonly hud: GameHud
  private toastTimer?: number

  constructor(private readonly root: HTMLElement, icon: (id: number) => string, actions: Actions, avatar: Avatar) {
    root.innerHTML = layout
    connectDiagnostics(root, actions.diagnostics)
    this.settings = new PauseSettings(this.dom, actions)
    this.hud = new GameHud(this.dom, icon)
    this.dialogue = new DialoguePanel(icon, actions.dialogueChoose)
    this.quests = new QuestTracker()
    this.classes = new ClassSheet(actions.classesClose, actions.classChoose)
    this.combat = new CombatHud(icon)
    this.defeat = new DefeatVeil()
    this.lobby = new OnlineLobby(actions.connect, avatar, actions.retryConnection)
    this.character = new CharacterEditor(actions.characterClose, actions.characterApply)
    this.achievements = new AchievementBook(actions.achievementsClose, actions.achievementChime)
    root.querySelectorAll('[data-achievements]').forEach(node => node.addEventListener('click', actions.achievementsOpen))
    root.querySelectorAll<HTMLElement>('[data-character]').forEach(node => node.addEventListener('click', () =>
      actions.characterOpen(node.dataset.character as CharacterTarget)))
    this.harbor = new Harbor(actions.sail, actions.harborClose, actions.skipVoyage)
    this.islandMap = new IslandMap(actions.islandMapClose, this.mapSource)
    this.minimap = new Minimap(this.mapSource)
    this.admin = new IslandAdminView(actions.administer, actions.adminClose)
    this.screens = Object.fromEntries(views.map(view => [view, by(view)])) as typeof this.screens
    this.inventory = new InventoryView(this.dom.get('inventory-content'), icon, actions)
    root.querySelectorAll<HTMLElement>('[data-home]').forEach(node => node.addEventListener('click', actions.home))
    root.querySelectorAll('[data-apply-update]').forEach(node => node.addEventListener('click', actions.applyUpdate))
    root.querySelectorAll<HTMLElement>('[data-resume]').forEach(node => node.addEventListener('click', () => {
      actions.resume(node.dataset.resume === 'drag' ? 'drag' : 'lock')
    }))
    this.dom.get('fullscreen-resume').addEventListener('click', actions.fullscreen)
    this.dom.get('release-mouse').addEventListener('click', actions.releaseMouse)
    this.dom.get('open-admin').addEventListener('click', actions.adminOpen)
    this.dom.get('open-island-map').addEventListener('click', actions.islandMapOpen)
    this.dom.get('open-classes').addEventListener('click', actions.classesOpen)
    this.dom.get('return').addEventListener('click', actions.return)
    this.dom.get('close-inventory').addEventListener('click', actions.inventoryClose)
    this.dom.get('reload').addEventListener('click', () => location.reload())
    this.dom.get('device-hint').hidden = matchMedia('(any-pointer: fine)').matches
  }

  state(state: State, focus = true) {
    const visible = state === 'playing' ? 'hud' : state
    this.combat.hold(state !== 'playing')
    if (state !== 'character-editor' && !this.screens['character-editor'].hidden) this.character.hide()
    if (state !== 'pause') this.settings.closeSubdialogs()
    for (const view of views) this.screens[view].hidden = view !== visible
    this.root.dataset.state = state
    if (focus && state !== 'playing') this.screens[visible].querySelector<HTMLElement>('h1,h2')?.focus({ preventScroll: true })
    this.dom.get('toast').hidden = true
  }

  clearIslandMaps() {
    this.minimap.clear()
    this.mapSource.clear()
  }

  homePreparing(preparing: boolean) { this.screens.home.toggleAttribute('data-preparing', preparing) }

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

  room(count?: number, mode: Mode = 'collect') {
    const label = count === undefined ? '' : `${mode === 'collect' ? 'Survival' : 'Freies Bauen'} · ${count}/${ROOM_SIZE} Spieler`
    for (const id of ['pause-room', 'hud-room'] as const) {
      this.dom.text(id, label)
      this.dom.get(id).hidden = !label
    }
  }

  /** Close the topmost settings subdialog; false when none was open. */
  closeSubdialog() { return this.settings.closeSubdialog() }

  textureStatus(quality: TextureQuality, detail: BlockSurfaceDetail) {
    let message = ''
    if (highResolution(quality)) {
      if (detail.pending) message = 'HiRes wird im Hintergrund geladen …'
      else if (detail.highResolution) {
        const limited = detail.resolution < textureQualities[quality].detail
        message = `HiRes mit ${detail.resolution} px aktiv${limited ? ' (Gerätelimit)' : ''}.`
      } else if (detail.resolution) message = 'HiRes konnte nicht geladen werden. Nahdetails mit 256 px sind aktiv.'
      else message = 'Die maximale Texturgröße dieses Geräts reicht für HiRes nicht aus.'
    }
    this.dom.text('texture-status', message)
  }

  optimalStatus(text: string, busy: boolean) { this.settings.optimalStatus(text, busy) }

  engineStatus(active: Preferences['engine'], message: string, busy: boolean) {
    this.settings.engineStatus(active, message, busy)
  }

  adminAccess(admin: boolean) {
    this.settings.adminAccess(admin)
  }

  pause(session: Session, avatar: Avatar, title: string, detail: string, control: Control, pointerAvailable: boolean,
    pointerHeld: boolean, fullscreenAvailable: boolean, admin: boolean) {
    this.dom.text('open-island-map', session.world.terrain.moon ? 'Mondkarte' : 'Inselkarte')
    this.dom.text('pause-mode', `${session.name} · ${biomeName(session.world.terrain.worldBiome)} · ${session.temporaryCreative ? 'Temporäres Creative' : modeName(session.mode)}`)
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

  /** Open the inventory screen, or the stall of `visit` in it. */
  showInventory(session: Session, control: Control, visit?: TradeVisit) {
    this.inventory.trade(visit)
    this.inventoryHeading(session)
    this.dom.get('continue-inventory').dataset.resume = control
    this.inventory.open(session)
    this.state('inventory')
  }

  updateInventory(session: Session) {
    this.inventoryHeading(session)
    this.inventory.render(session)
  }

  /** Show newer lists of the open stall, or leave the stall with undefined. */
  updateTrade(session: Session, visit?: TradeVisit) {
    this.inventory.trade(visit)
    this.updateInventory(session)
  }

  private inventoryHeading(session: Session) {
    const free = session.creative
    const station = session.activeStation
    const visit = this.inventory.trading
    this.dom.text('inventory-context', visit ? visit.title : station ? stationLabel[station] : free ? 'Freies Bauen' : 'Sammelmodus')
    this.dom.text('inventory-title', visit ? `Handel mit ${visit.name}` : session.chestView ? 'Kiste'
      : free ? 'Materialien & Werkzeuge' : 'Inventar & Herstellung')
  }

  preferences(preferences: Preferences) {
    this.settings.render(preferences)
  }


  /** Show the seen and mined blocks of a global journal in the material catalog. */
  blockJournal(journal?: AchievementData) {
    this.inventory.trackBlocks(journal && blockCollection(journal))
  }

  feedback(message: string) {
    window.clearTimeout(this.toastTimer)
    this.dom.text('toast', message)
    this.dom.get('toast').hidden = false
    this.toastTimer = window.setTimeout(() => { this.dom.get('toast').hidden = true }, 2400)
  }
}
