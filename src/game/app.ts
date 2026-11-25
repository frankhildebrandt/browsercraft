import type { ActiveIsland, IslandStart, LocalIsland, OnlineIsland } from './active-island'
import { islandMoment } from './active-island'
import { IslandView } from '../render/island-view'
import { HomeShowcase } from './home-showcase'
import { islandFocus, mix, smooth } from './voyage-camera'
import { BlockEffects } from '../render/block-effects'
import { Renderer } from '../render/renderer'
import { OnlineClient, islands, multiplayerAccount, multiplayerAvailable, multiplayerProtocol } from '../multiplayer/client'
import type { OnlineStatus } from '../multiplayer/client'
import type { Avatar } from '../characters/appearance'
import { avatarName } from '../characters/appearance'
import { readAvatar, writeAvatar } from '../save/character-preference'
import { localAchievements, saveLocalAchievements } from '../save/local-achievements'
import type { Connect, Peer, ServerMessage, Welcome } from '../multiplayer/protocol'
import { readPreferences, writePreferences } from '../save/preferences'
import type { Preferences } from '../save/preferences'
import { BrowserSaves } from '../save/browser-saves'
import { entryOf } from '../save/save-record'
import type { SaveRecord, WorldEntry } from '../save/save-record'
import { SessionSave } from '../save/session-save'
import { ClientUpdates } from '../update/release'
import { storeResume, takeResume } from '../update/resume'
import type { OnlineResume } from '../update/resume'
import { CLIENT_VERSION } from '../update/version'
import { UI } from '../ui/ui'
import type { CharacterTarget, State } from '../ui/ui'
import { biomeName } from '../world/biomes'
import { ChunkManager } from '../world/chunk-manager'
import type { ChartPoint, Destination } from '../world/sea-chart'
import { atmosphereEdit, creativeStatus } from '../world/island-admin'
import type { IslandAdminCommand, IslandResetSettings } from '../world/island-admin'
import { SIZE, chunkOf, columnKey, sameCell } from '../world/grid'
import type { Vec3 } from '../world/grid'
import { World } from '../world/world'
import { blendWeather } from '../world/weather'
import { IslandClock } from './island-clock'
import type { IslandMoment } from './island-clock'
import { DAY_LENGTH } from '../world/night-sky'
import { Sound } from './audio'
import { InventoryCommands } from './inventory-commands'
import { FrameStats } from './fps'
import { GameDiagnostics } from './diagnostics'
import { Fires } from './fire'
import { InputManager } from './input'
import { InteractionSystem } from './interaction'
import { LocalIslands, localArrival } from './local-islands'
import { returnMessage } from './offshore'
import type { Hazard } from './offshore'
import { bodyClear, bodyIntersects } from './player'
import { stepPlayer } from './player-step'
import type { PlayerPickup } from './player-step'
import { PlayState } from './play-state'
import { Pointer } from './pointer'
import { Session, startPose } from './session'
import type { Mode } from './session'
import { Voyage } from './voyage'
import { VoyageChunks } from './voyage-chunks'
import { AchievementTracker } from './achievements/tracker'
import { readAchievements, type AchievementView, type Unlock } from './achievements/journal'

const STORAGE_MESSAGE = 'Der Browserspeicher ist nicht verfügbar. Neue Welten bleiben für diese Sitzung spielbar.'
const LEGACY_INVENTORY = 'Dein früheres Inselinventar wartet hier. Mach Platz und tritt der Insel erneut bei, um es zu übernehmen.'
const UPDATE_ATTEMPT = 'wuerfelwild.client-update-attempt'

interface Draft { record: SaveRecord; expected: number }
interface LocalVoyage {
  warm?: VoyageChunks
  result?: Promise<{ arrival: Session; local: LocalIslands; recovered: boolean } | { error: unknown } | undefined>
}

function id() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
}

export class App {
  private readonly localJournal = localAchievements()
  private onlineJournal?: AchievementView
  private readonly view: IslandView
  private readonly blockEffects: BlockEffects
  private readonly renderer: Renderer
  private readonly ui: UI
  private readonly updates: ClientUpdates
  private readonly input: InputManager
  private readonly pointer: Pointer
  private readonly playState: PlayState
  private readonly audio = new Sound()
  private readonly service = new BrowserSaves((operation, ms) => this.diagnostics.task(`Spielstand im Worker · ${operation}`, ms))
  private readonly fps = new FrameStats()
  private readonly diagnostics = new GameDiagnostics(() => {
    const { triangles, calls, geometries, textures, programs, shadows, reflection, overviewWork, renderTimes, startupStage, surveyMs } = this.renderer.stats
    const chunks = this.active?.chunks
    const pass = shadows ? ', Schattenkarte erneuert' : reflection ? ', Reflexion erneuert' : ''
    const { lodQuality, distance } = this.prefs
    const overview = overviewWork ? `, Fernansicht: ${overviewWork}` : ''
    const stages = [
      [`GPU vorbereiten (${startupStage ?? 'Start'})`, renderTimes.startup],
      ['Fernansicht übernehmen', renderTimes.overview], ['Szene', renderTimes.scene], ['LOD-Sichtbarkeit', renderTimes.lod], ['LOD-Nähte', renderTimes.seams],
      ['Licht', renderTimes.lights], ['Effekte', renderTimes.effects], ['Spiegelung', renderTimes.reflection],
      ['WebGL-Aufruf', renderTimes.draw], ['Kantenglättung', renderTimes.antialiasing],
    ].flatMap(([name, ms]) => Number(ms) >= 1 ? [`${name} ${Math.round(Number(ms))} ms`] : [])
    const terrain = chunks ? ` · Chunks ${chunks.loaded} geladen / ${chunks.pending} offen · Mesh-Transfer ${(chunks.meshInputBytes / 1048576).toFixed(1)} MiB gesamt` : ''
    const survey = surveyMs >= 1 ? ` · Inselplan im Worker ${Math.round(surveyMs)} ms` : ''
    const { context, cached, decoded, pending, voices } = this.audio.diagnostics
    const sound = `Audio ${context} · ${cached} Dateien, ${decoded} Clips, ${pending} in der Dekodierwarteschlange, ${voices} Stimmen`
    return `${triangles} Dreiecke, ${calls} Draw Calls, ${geometries} GPU-Geometrien, ${textures} Texturen, ${programs} Shaderprogramme${pass}${overview}${terrain}${survey} · LOD ${lodQuality}, Detail ${distance} | ${sound}${stages.length ? ` | ${stages.join(', ')}` : ''}`
  })
  private readonly chunkTiming = (ms: number) => this.diagnostics.task('Chunk-Antwort', ms)
  private readonly markPreviewChunks = () => this.diagnostics.mark('Chunks')
  private readonly prefs = readPreferences()
  private avatar = readAvatar()
  private characterTarget?: CharacterTarget
  private applyingCharacter = false
  private readonly drafts = new Map<string, Draft>()
  private active?: ActiveIsland
  private peers: readonly Peer[] = []
  private connection?: OnlineClient
  private continuation?: OnlineResume
  private applyingUpdate = false
  private updateTimer?: number
  private blockedUpdate?: string
  private islandList?: AbortController
  private voyage?: Voyage
  private localVoyage?: LocalVoyage
  private lastStrike = 0
  private arrivalNotice?: { title: string; detail: string }
  private respawnCause?: Hazard
  private preview?: HomeShowcase
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  private loading: 'new' | 'load' | 'return' | 'respawn' = 'new'
  private operation = 0
  private lastFrame = 0
  private hudTime = 0
  private animation = 0
  private contextLost = false
  private lastState: State = 'home'
  private changingWorld = false
  private recoveringPose = false

  constructor(canvas: HTMLCanvasElement, root: HTMLElement, private onFirstPaint?: () => void) {
    this.renderer = new Renderer(canvas, undefined, true)
    this.blockEffects = new BlockEffects(this.renderer, this.audio)
    this.renderer.setLodQuality(this.prefs.lodQuality)
    this.ui = new UI(root, this.renderer.icon, {
      create: (name, seed, mode) => this.create(name, seed, mode), load: id => void this.load(id),
      connect: profile => this.connect(profile),
      characterOpen: target => this.openCharacter(target),
      characterClose: () => this.closeCharacter(),
      characterApply: avatar => this.applyCharacter(avatar),
      achievementsOpen: () => this.openAchievements(),
      achievementsClose: () => this.closeAchievements(),
      achievementChime: tier => this.audio.achievement(tier),
      resume: control => this.playState.resume(control), fullscreen: () => this.resumeFullscreen(), releaseMouse: () => this.playState.pause(),
      adminOpen: () => this.openAdmin(), adminClose: () => this.closeAdmin(), administer: command => this.administer(command),
      home: () => void this.home(), save: () => void this.localSave?.flush(),
      return: () => this.returnToStart(), inventoryClose: () => this.playState.pause(),
      harborClose: () => this.closeHarbor(), sail: (island, origin) => this.startVoyage(island, origin),
      islandMapClose: () => this.playState.closeMap(),
      skipVoyage: () => this.skipVoyage(),
      applyUpdate: () => void this.applyUpdate(),
      choose: index => this.select(index, false),
      assign: (slot, id) => this.inventory?.assign(slot, id), move: (from, to) => this.inventory?.move(from, to),
      craft: (index, amount) => this.inventory?.craft(index, amount),
      chest: command => this.inventory?.chest(command),
      diagnostics: () => this.diagnosticText(),
      setting: (key, value) => this.setting(key, value),
    }, this.avatar)
    this.view = new IslandView(this.renderer, this.ui.hud, this.audio, this.prefs, () => this.avatar)
    this.updates = new ClientUpdates(CLIENT_VERSION, release => {
      this.ui.release(Boolean(release), this.applyingUpdate)
      this.queueUpdate()
    })
    this.input = new InputManager(canvas, {
      look: (dx, dy) => this.active?.session.player.look(dx, dy, this.prefs.sensitivity / 100),
      select: (index, relative) => this.select(index, relative),
      inventory: () => this.openInventory(), harbor: () => void this.openHarbor(),
      islandMap: () => this.playState.openMap(),
      fly: () => this.toggleFly(), glide: () => this.toggleGlider(),
      creative: () => this.toggleCreative(),
      view: () => this.setting('view', this.prefs.view === 'first' ? 'third' : 'first'),
      blur: () => this.blur(), debug: () => this.setting('debug', !this.prefs.debug),
      releasedMine: () => this.active?.interaction.stopMining(),
    })
    this.pointer = new Pointer(canvas, () => {
      if (this.state === 'playing') this.updateHud()
      else this.playState.play('lock')
    }, () => {
      const outcome = this.playState.pointerLost()
      if (outcome === 'required') this.ui.pointerRequired(this.pointer.fullscreenAvailable)
      else if (outcome === 'released') this.ui.pointerReleased(this.pointer.fullscreenAvailable)
    }, () => {
      if (!this.playState.pointerUnavailable()) return
      this.ui.pointerRequired(this.pointer.fullscreenAvailable, 'Der Browser hat den Mausfang abgelehnt. Mit Enter oder Klick auf Fortsetzen erneut versuchen.')
    }, () => this.ui.feedback('Die Tastensperre für Esc wurde abgelehnt.'), this.onMenuKey)
    this.playState = new PlayState(this.pointer.supported ? 'lock' : 'drag', {
      pointer: this.pointer,
      availability: () => ({ hasIsland: Boolean(this.active), contextLost: this.contextLost,
        updating: this.applyingUpdate, voyaging: Boolean(this.voyage) }),
      screenChanged: state => this.changeScreen(state),
      showPause: (detail, title, held) => this.showPause(detail, title, held),
      showMap: () => {
        if (!this.active) return
        this.ui.islandMap.show(this.active.session)
        this.audio.play('ui')
      },
      hideMap: () => this.ui.islandMap.hide(),
      resumeFeedback: () => {
        this.audio.activate()
        this.audio.play('ui')
      },
      preparePlay: () => {
        const active = this.active
        if (!active) return
        active.session.station = null
        if (active.kind === 'online') active.online.command({ type: 'resume' })
      },
      activatePlay: control => {
        this.input.activate(control)
        this.updateHud()
      },
      clearMarks: () => {
        this.renderer.mark()
        this.renderer.resetHeldItem()
      },
    })
    this.ui.preferences(this.prefs)
    void Promise.all([multiplayerAvailable(), multiplayerAccount()]).then(([available, account]) => {
      const join = this.ui.lobby.available(available, account)
      if (join) this.connect(join, true)
    })
    this.audio.configure(this.prefs)
    window.addEventListener('resize', this.resize)
    window.addEventListener('online', () => {
      this.connection?.reconnect()
      void this.updates.check()
      this.queueUpdate()
    })
    window.visualViewport?.addEventListener('resize', this.resize)
    document.addEventListener('visibilitychange', () => {
      this.lastFrame = 0
      this.fps.reset()
      this.diagnostics.breakFrameSequence()
      this.audio.preload()
      if (document.hidden) {
        this.audio.soundtrack()
        this.audio.weather()
      }
    })
    window.addEventListener('error', event => this.diagnostics.error('JavaScript', event.error ?? event.message))
    window.addEventListener('unhandledrejection', event => this.diagnostics.error('Promise', event.reason))
    this.observeBrowserTasks()
    this.monitorMainThread()
    window.addEventListener('keydown', this.onMenuKey, true)
    canvas.addEventListener('click', () => {
      if (this.playState.needsPointer) this.playState.requestPointer()
    })
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault()
      this.diagnostics.breakFrameSequence()
      this.lastState = this.state
      this.contextLost = true
      this.fail('Der Grafikkontext wurde unterbrochen. Bei einer Wiederherstellung erscheint das Pausenmenü. Du kannst auch die Seite neu laden.')
      void this.localSave?.flush()
    })
    canvas.addEventListener('webglcontextrestored', () => {
      this.contextLost = false
      this.resize()
      if (this.state === 'home') return
      if (this.lastState === 'loading' && this.active) this.playState.moveTo('loading')
      else if (this.lastState === 'sailing' && this.voyage) this.playState.moveTo('sailing')
      else if (this.active) this.playState.pause('Die Grafik wurde wiederhergestellt.')
      else this.openHome()
    })
    this.resize()
    this.openHome()
    this.updates.start()
    this.continueAfterUpdate()
    requestAnimationFrame(this.frame)
  }

  private resize = () => {
    if (!this.contextLost) this.renderer.resize(this.prefs, this.prefs.distance)
  }

  private observeBrowserTasks() {
    if (typeof PerformanceObserver === 'undefined' || !PerformanceObserver.supportedEntryTypes?.includes('longtask')) return
    try {
      new PerformanceObserver(list => {
        if (document.hidden) return
        for (const entry of list.getEntries()) this.diagnostics.task('Browser-Long-Task', entry.duration)
      }).observe({ type: 'longtask' })
    } catch { /* Frame and chunk timing also work without browser task entries. */ }
  }

  /** Compare a low-rate timer with the frame clock, including on browsers without Long Tasks. */
  private monitorMainThread() {
    const interval = 125
    let last = performance.now()
    let visible = !document.hidden
    document.addEventListener('visibilitychange', () => {
      last = performance.now()
      visible = !document.hidden
    })
    window.setInterval(() => {
      const now = performance.now()
      if (visible && !document.hidden && now - last >= interval + 100) {
        this.diagnostics.task(`Hauptthread-Timer · ${this.state}`, now - last - interval, now)
      }
      last = now
    }, interval)
  }

  private get state() { return this.playState.screen }
  private get control() { return this.playState.control }
  private get localSave() { return this.active?.kind === 'local' ? this.active.save : undefined }

  private changeScreen(state: State) {
    if (state !== 'character-editor') {
      this.characterTarget = undefined
      this.applyingCharacter = false
    }
    if (state !== 'harbor') {
      this.islandList?.abort()
      this.islandList = undefined
    }
    if (state !== 'inventory' && this.active?.session.chest) {
      if (this.active.kind === 'online') this.active.online.command({ type: 'chest-close' })
      this.active.session.closeChest()
    }
    if (state !== 'home') this.revealStartup()
    this.ui.state(state)
    if (state === 'playing') {
      this.audio.soundtrack(this.active?.session.world.terrain.biome)
      return
    }
    this.audio.soundtrack()
    if (this.active?.kind === 'local') this.active.session.achievementTracker?.publish()
    if (state !== 'sailing') this.audio.weather()
    this.input.activate(null)
    this.active?.session.player.stopHorizontal()
    this.view.motion = 'Idle'
    this.connection?.suspend()
    this.active?.interaction.reset()
  }

  private openHome() {
    this.playState.moveTo('home')
    if (!this.preview) {
      this.ui.homePreparing(true)
      this.preview = new HomeShowcase(this.renderer, id, error => {
        this.preview?.dispose()
        this.preview = undefined
        this.fail(error)
      }, this.chunkTiming)
    }
    void this.refreshWorlds()
  }

  private revealStartup() {
    const reveal = this.onFirstPaint
    this.onFirstPaint = undefined
    reveal?.()
    return Boolean(reveal)
  }

  private continueAfterUpdate() {
    try {
      if (sessionStorage.getItem(UPDATE_ATTEMPT) === CLIENT_VERSION) sessionStorage.removeItem(UPDATE_ATTEMPT)
    } catch { /* Updates leave the open world in place when session storage is unavailable. */ }
    const resume = takeResume()
    if (resume?.type === 'local') void this.load(resume.id, resume.flying, true)
    else if (resume?.type === 'online') {
      this.continuation = resume
      const { code, name, avatar, pose, account, islandRevision } = resume
      this.connect({ type: 'join', code, name, avatar, resume: pose, account, islandRevision }, true)
    }
  }

  private queueUpdate(delay = 1500) {
    const release = this.updates.available
    if (!release || this.applyingUpdate || this.updateTimer !== undefined || this.blockedUpdate === release.version) return
    this.updateTimer = window.setTimeout(() => {
      this.updateTimer = undefined
      void this.applyUpdate(true)
    }, delay)
  }

  private canApplyUpdate(automatic: boolean) {
    if (this.contextLost || this.changingWorld || this.voyage || this.state === 'loading' || this.state === 'sailing' || this.state === 'admin' || this.state === 'character-editor' ||
      (this.state === 'error' && this.active)) return false
    const focus = document.activeElement
    return !automatic || this.state !== 'home' || !focus?.matches('input, textarea, select, [contenteditable="true"]')
  }

  private async applyUpdate(automatic = false) {
    const release = this.updates.available
    if (!release || this.applyingUpdate || (automatic && this.blockedUpdate === release.version)) return
    if (!this.canApplyUpdate(automatic)) {
      if (automatic) this.queueUpdate(4000)
      return
    }
    this.applyingUpdate = true
    this.ui.release(true, true)
    const active = this.active
    const online = active?.kind === 'online' ? active.online : undefined
    let frozen = false
    let reloading = false
    try {
      if (automatic && sessionStorage.getItem(UPDATE_ATTEMPT) === release.version) {
        this.blockedUpdate = release.version
        return
      }
      if ((online || this.continuation) && await multiplayerProtocol() !== release.protocol) {
        if (!automatic) this.ui.feedback('Der Spielserver ist für diesen Client-Build noch nicht erreichbar.')
        return
      }
      if (this.active !== active || this.updates.available !== release || !this.canApplyUpdate(automatic)) return
      if (online && !online.canReload) throw new Error('Das Update wartet, bis dein Charakterschlüssel gespeichert werden kann.')

      this.ui.loading('Würfelwild wird aktualisiert', 'Der Spielstand wird für den neuen Client vorbereitet.')
      this.playState.moveTo('loading')
      frozen = true
      if (active?.kind === 'local') {
        if (!await active.save.flush()) throw new Error('Das Update wartet, bis deine Welt gespeichert werden kann.')
        this.drafts.delete(active.session.id)
      }
      for (const [id, draft] of this.drafts) {
        await this.service.put(draft.record, draft.expected)
        this.drafts.delete(id)
      }
      if (active?.kind === 'online') {
        const { player, bar, mode, savedSelection: selected } = active.session
        const { code, name, avatar, account, islandRevision } = active.online.resumeAt(active.online.code, player.pose)
        storeResume({ type: 'online', code, name, avatar, account, islandRevision, pose: player.pose, bar, selected, flying: mode === 'free' && player.flying })
      } else if (active) {
        storeResume({ type: 'local', id: active.session.id, flying: active.session.player.flying })
      } else storeResume(this.continuation)
      sessionStorage.setItem(UPDATE_ATTEMPT, release.version)
      location.reload()
      reloading = true
    } catch (error) {
      if (automatic) this.blockedUpdate = release.version
      const detail = error instanceof Error ? error.message : 'Das Client-Update konnte nicht übernommen werden.'
      if (frozen && active) this.playState.pause(detail)
      else {
        if (frozen) this.openHome()
        this.ui.feedback(detail)
      }
    } finally {
      if (!reloading) {
        this.applyingUpdate = false
        this.ui.release(Boolean(this.updates.available))
        this.queueUpdate(4000)
      }
    }
  }

  private async refreshWorlds() {
    const operation = this.operation
    let entries: WorldEntry[] = []
    let warning = ''
    try { entries = await this.service.list() } catch { warning = STORAGE_MESSAGE }
    if (this.state !== 'home' || operation !== this.operation) return
    for (const draft of this.drafts.values()) {
      const entry = { ...entryOf(draft.record.id, draft.record), unsaved: true }
      entries = entries.filter(world => world.id !== entry.id)
      entries.push(entry)
    }
    this.ui.worlds(entries.sort((a, b) => b.updated - a.updated), warning)
  }

  private create(name: string, seed: string, mode: Mode) {
    if (this.state !== 'home' || this.applyingUpdate) return
    this.audio.activate()
    const fresh = id()
    const session = new Session(fresh, name || 'Meine Welt', seed || fresh.slice(0, 8), mode)
    this.begin(session, 'new', { kind: 'local', revision: 0, local: LocalIslands.start(session) })
  }

  private async load(id: string, flying = false, automatic = false) {
    if (this.state !== 'home' || this.applyingUpdate) return
    if (!automatic) this.audio.activate()
    const operation = ++this.operation
    this.ui.loading('Welt wird geladen', 'Der Spielstand wird geprüft.')
    this.playState.moveTo('loading')
    try {
      const draft = this.drafts.get(id)
      const record = draft?.record ?? await this.service.load(id)
      if (operation !== this.operation) return
      const session = new Session(id, record.name, record.seed, record.mode, record)
      session.player.flying = flying && session.mode === 'free'
      const local = record.expedition ? new LocalIslands(record.expedition) : LocalIslands.start(session)
      this.begin(session, 'load', { kind: 'local', revision: draft?.expected ?? record.revision, local })
      if ('recovered' in record && record.recovered) this.noticeIslandRecovery()
    } catch (error) {
      if (operation === this.operation) this.fail(error instanceof Error ? error.message : 'Die Welt konnte nicht geladen werden.')
    }
  }

  private connect(profile: Connect, automatic = false) {
    if (this.state !== 'home' || this.applyingUpdate) return
    if (!automatic) this.audio.activate()
    this.ui.loading('Raum wird geöffnet', 'Verbindung zum Mehrspieler-Server wird aufgebaut.')
    this.playState.moveTo('loading')
    const failed = (detail: string) => {
      if (!automatic || this.active) {
        this.fail(detail)
        return
      }
      this.connection?.close()
      this.connection = undefined
      if (this.state !== 'loading') return
      this.ui.network()
      this.openHome()
      this.ui.lobby.automaticJoinFailed(detail)
    }
    try {
      const connection = new OnlineClient(profile,
        message => this.receiveOnline(connection, message, failed),
        detail => { if (this.connection === connection) failed(detail) },
        status => { if (this.connection === connection) this.onlineStatus(status, failed) },
        automatic && profile.account === 'watchyt')
      this.connection = connection
    } catch {
      failed('Die Verbindung zum Mehrspieler-Server konnte nicht geöffnet werden.')
    }
  }

  private onlineStatus(status: OnlineStatus, failed: (detail: string) => void) {
    if (status === 'online') {
      this.ui.network()
      return
    }
    if (this.applyingCharacter) this.characterRejected('Verbindung unterbrochen. Versuche es erneut, sobald du wieder verbunden bist.')
    this.input.releaseActions()
    this.active?.interaction.stopMining()
    if (this.active?.session.temporaryCreative) {
      this.setTemporaryCreative(this.active, false)
      if (this.state === 'admin') this.ui.admin.status('Creative wurde beim Verbindungsabbruch beendet.')
    }
    this.updatePeers([])
    if (this.voyage && !this.voyage.accepted) this.voyage.failure = 'Die Verbindung wurde während der Überfahrt unterbrochen.'
    if (status === 'upgrade') {
      this.ui.network('Client-Update für den Mehrspieler erforderlich.')
      void this.updates.check()
      if (!this.active) failed('Client-Update für den Mehrspieler erforderlich.')
      return
    }
    this.ui.network('Welt wird im Hintergrund neu verbunden · Bauen wartet')
    if (!this.active) this.ui.loading('Verbindung wird wiederhergestellt', 'Dein Charakter verbindet sich erneut mit seiner Insel.')
  }

  private receiveOnline(connection: OnlineClient, message: ServerMessage, failed: (detail: string) => void) {
    if (connection !== this.connection) return
    if (message.type === 'error') {
      failed(message.message)
      return
    }
    if (message.type === 'welcome') {
      this.ui.lobby.setAvatar(connection.avatar, connection.usesAccount)
      const id = `online-${message.code}`
      const active = this.active
      const sameIsland = active?.kind === 'online' && active.online === connection && active.session.id === id
      const islandRevision = message.islandRevision ?? 0
      const reset = message.reset || (sameIsland && islandRevision !== active.islandRevision)
      if (sameIsland && !reset && active.session.seed === message.seed &&
        active.session.world.terrain.version === message.generator && active.session.mode === message.mode &&
        active.session.world.terrain.biomeOverride === message.biome &&
        (message.width === undefined || active.session.world.width === message.width) &&
        (message.depth === undefined || active.session.world.depth === message.depth) &&
        (message.shape === undefined || active.session.world.terrain.shape === message.shape)) {
        this.onlineJournal = message.achievements
        this.refreshOnline(active, message)
        return
      }
      const world = new World(id, message.seed, message.deltas, message.generator, false, undefined, message.width, message.shape, message.biome, message.depth)
      const fire = new Fires(world, message.fires)
      const session = new Session(id, message.island, message.seed, message.mode, undefined, { world, fire })
      if (message.player) session.character.restore(message.player)
      session.player.teleport(message.pose)
      const resume = this.continuation
      this.continuation = undefined
      if (resume?.code === message.code && (resume.islandRevision ?? 0) === islandRevision) {
        session.select(resume.selected)
        if (session.mode === 'free') {
          session.bar.splice(0, session.bar.length, ...resume.bar)
          session.player.flying = resume.flying
        }
      }
      if (reset && sameIsland) {
        session.select(active.session.savedSelection)
        session.bar.splice(0, session.bar.length, ...active.session.bar)
        this.clearVoyage()
      }
      const clock = new IslandClock()
      this.syncClock({ session, clock }, message, true)
      session.tutorial = 5
      this.lastStrike = 0
      this.switchIsland()
      this.onlineJournal = message.achievements
      this.begin(session, 'load', { kind: 'online', online: connection, clock, legacyPending: message.legacyPending, islandRevision })
      if (message.recovered) this.noticeIslandRecovery()
      else if (reset) this.arrivalNotice = { title: 'Am Bootssteg', detail: 'Die Insel wurde neu erzeugt.' }
      this.ui.room(message.code, 1, session.mode)
      this.ui.lobby.remember(message.code)
      return
    }
    if (message.type === 'sail-refused') {
      if (this.voyage) this.voyage.failure = message.message
      return
    }
    const active = this.active
    if (active?.kind !== 'online' || active.online !== connection) return
    const { session } = active
    if (message.type === 'achievements') {
      this.onlineJournal = message.view
      this.achievementUpdate(message.view, message.unlocks)
    } else if (message.type === 'appearance') {
      if (connection.usesAccount) this.ui.lobby.setAvatar(connection.avatar)
      const saved = connection.usesAccount || this.setLocalAvatar(connection.avatar)
      if (this.applyingCharacter) {
        this.applyingCharacter = false
        this.ui.character.busy(false)
        this.closeCharacter(saved ? 'Figur übernommen.' : 'Figur übernommen · nur für diese Sitzung.')
      }
    } else if (message.type === 'appearance-refused') {
      if (this.applyingCharacter) this.characterRejected(message.message)
    } else if (message.type === 'admin-result') {
      if (message.success && message.creative !== undefined) this.setTemporaryCreative(active, message.creative)
      this.adminFeedback(message.message, !message.success)
    } else if (message.type === 'admin-role') {
      this.ui.adminAccess(message.admin)
      if (!message.admin) {
        this.setTemporaryCreative(active, false)
        this.closeAdmin()
      }
      this.ui.feedback(message.admin ? 'Du hast jetzt Adminrechte auf dieser Insel.' : 'Deine Adminrechte für diese Insel wurden entzogen.')
    } else if (message.type === 'teleport') {
      session.player.teleport(message.pose)
      this.audio.resetMovement()
      session.station = null
      session.closeChest()
      active.interaction.reset()
      this.input.releaseActions()
      this.renderer.mark()
      if (this.state === 'inventory') this.ui.updateInventory(session)
      if (this.state === 'island-map') this.ui.islandMap.show(session)
      this.updateHud()
      this.ui.feedback('Teleportiert.')
    } else if (message.type === 'state') {
      this.syncClock(active, message)
      this.ui.room(connection.code, message.peers.length, session.mode)
      if (!this.voyage) this.updatePeers(message.peers.filter(peer => peer.id !== connection.id))
      const strike = message.peers.find(peer => peer.id === connection.id)?.strike ?? 0
      if (strike > this.lastStrike && this.state === 'playing') this.view.swing(this.animation)
      this.lastStrike = strike
    } else if (message.type === 'block') {
      const old = session.world.read(...message.cell)
      session.world.applyRemote(...message.cell, message.block)
      this.blockEffects.remote(session, message, old, active.interaction.hit, this.state === 'playing')
    } else if (message.type === 'water') {
      for (const change of message.changes) session.world.applyFlow(...change)
    } else if (message.type === 'fire') {
      session.fire.replace(message.fires)
      if (message.ignition && this.state === 'playing') this.audio.play('fire', undefined,
        { cell: message.ignition, listener: session.player.pose })
      this.view.invalidateLights()
    } else if (message.type === 'player') {
      session.character.restore(message.player)
      if ((message.cue === 'craft' && this.state === 'inventory') || (message.cue === 'pickup' && this.state === 'playing')) {
        this.audio.play(message.cue)
      }
      session.station = message.station
      if (this.state === 'inventory') this.ui.updateInventory(session)
      else this.updateHud()
    } else if (message.type === 'health') session.offshore.restore(message.offshore)
    else if (message.type === 'station') this.openInventory(message.cell)
    else if (message.type === 'chest') {
      if (message.player) session.character.restore(message.player)
      if (message.open && message.chest) {
        if (this.state !== 'playing') {
          connection.command({ type: 'chest-close' })
          return
        }
        session.remoteChest = message.chest
        this.openInventory(null, message.chest.cell)
      } else if (this.state === 'inventory' && session.chest) {
        if (!message.chest) session.closeChest()
        else if (sameCell(session.chest, message.chest.cell)) session.remoteChest = message.chest
        this.ui.updateInventory(session)
      }
    }
    else if (message.type === 'mining') {
      const { interaction } = active
      interaction.progress = this.input.miningHeld && message.slot === session.selected &&
        message.target?.every((coordinate, axis) => coordinate === interaction.hit?.cell[axis]) ? message.progress : 0
    } else if (message.type === 'return') {
      session.player.teleport(message.pose)
      session.station = null
      this.loading = 'load'
      this.arrivalNotice = { title: 'Zurück am Startpunkt', detail: returnMessage(message.cause) }
      this.ui.loading('Zurück an Land', 'Der Startpunkt wird geladen.')
      this.playState.moveTo('loading')
    } else if (message.type === 'notice' && (this.state === 'playing' || this.state === 'inventory')) this.ui.feedback(message.message)
  }

  private refreshOnline(active: OnlineIsland, message: Welcome) {
    const { session, interaction } = active
    this.setTemporaryCreative(active, false)
    session.world.refreshReplica(message.deltas)
    session.fire.replace(message.fires)
    this.syncClock(active, message, true)
    session.station = null
    session.closeChest()
    active.legacyPending = message.legacyPending
    if (message.player) session.character.restore(message.player)
    if (!bodyClear(session.player.pose.position, session.world.read)) session.player.teleport(message.pose)
    interaction.reset()
    this.input.releaseActions()
    this.lastStrike = 0
    this.ui.adminAccess(active.online.canAdmin)
    if (!active.online.canAdmin) this.closeAdmin()
    this.view.invalidateLights()
    if (this.state === 'playing') active.online.command({ type: 'resume' })
    if (this.state === 'inventory') this.ui.updateInventory(session)
    this.updateHud()
  }

  private begin(session: Session, loading: 'new' | 'load', source: IslandStart, warm?: VoyageChunks) {
    const started = performance.now()
    this.preview?.dispose()
    this.preview = undefined
    const previewDisposed = performance.now()
    this.diagnostics.task('Startvorschau abbauen', previewDisposed - started)
    this.renderer.setIsland(session.world)
    this.renderer.setMooring(session.world.dock.moored)
    this.diagnostics.task('Insel-Renderer einrichten', performance.now() - previewDisposed)
    this.loading = loading
    this.view.beginIsland()
    this.audio.resetMovement()
    this.arrivalNotice = undefined
    this.recoveringPose = false
    const fail = (error: string) => this.fail(error)
    const chunks = warm?.attach(this.renderer, fail) ?? new ChunkManager(session.world, this.renderer, fail,
      () => Boolean(this.voyage) || this.renderer.islandPresented, this.chunkTiming)
    const interaction = new InteractionSystem(session, {
      notice: message => this.ui.feedback(message),
      changed: (cell, face, id, placed) => {
        session.achievementTracker?.add(placed ? 'placed' : 'mined')
        this.view.swing(this.animation)
        this.blockEffects.local(session, cell, face, id, placed, interaction.hit)
        this.localSave?.change()
        this.updateHud()
      },
      fireChanged: (cell, lit) => {
        this.view.swing(this.animation)
        if (lit) {
          session.achievementTracker?.add('fires')
          this.renderer.particles.burst(cell, [0, 1, 0], '#ffa64d', true)
        }
        this.audio.play(lit ? 'fire' : 'place')
        this.view.invalidateLights()
        this.localSave?.change()
        this.updateHud()
      },
      useStation: cell => this.openInventory(cell),
      useChest: cell => this.openInventory(null, cell),
      resonated: (cell, frequency) => {
        this.view.swing(this.animation)
        this.audio.resonate(frequency, { cell, listener: session.player.pose })
        this.localSave?.change()
      },
      barrierChanged: (_cell, id, open) => {
        this.view.swing(this.animation)
        this.audio.play(open ? 'open' : 'close', id)
        this.localSave?.change()
      },
    })
    if (source.kind === 'local') {
      const { local, revision } = source
      const save = new SessionSave(session, this.service, revision, notice => {
        if (notice.failed) this.diagnostics.error('Speichern', notice.text)
        if (this.active?.session === session) this.ui.saving(notice.text, notice.failed)
      }, local.record)
      const inventory = new InventoryCommands(session, this.ui, this.audio, save)
      this.active = { kind: 'local', session, chunks, interaction, inventory, save, local }
      session.achievementTracker = new AchievementTracker(session.world, this.localJournal, session.islandAchievements,
        (view, unlocks) => {
          saveLocalAchievements(view.global)
          save.change()
          if (this.active?.session === session) this.achievementUpdate(view, unlocks)
        })
    } else {
      const inventory = new InventoryCommands(session, this.ui, this.audio, undefined, source.online)
      this.active = { ...source, session, chunks, interaction, inventory }
    }
    this.ui.room()
    this.ui.saving('')
    this.diagnostics.task('Inselwechsel', performance.now() - started)
    if (this.voyage) return
    this.ui.loading('Landschaft entsteht', `${biomeName(session.world.terrain.biome)} · Seed ${session.seed}`)
    this.playState.moveTo('loading')
  }

  private async home() {
    if (this.changingWorld || this.applyingUpdate) return
    this.changingWorld = true
    this.operation++
    this.clearVoyage()
    this.connection?.close()
    this.connection = undefined
    this.onlineJournal = undefined
    this.ui.achievements.clear()
    this.continuation = undefined
    this.ui.network()
    const active = this.active
    if (active) {
      const validPose = !(this.recoveringPose && this.state === 'error')
      this.ui.loading('Zurück zur Weltübersicht', validPose && active.kind === 'local' ? 'Der aktuelle Stand wird gespeichert.' : 'Die Weltübersicht wird geöffnet.')
      this.playState.moveTo('loading')
      if (validPose && active.kind === 'local') {
        const stored = await active.save.flush()
        if (stored) this.drafts.delete(active.session.id)
        else if (active.save.draft) {
          const record = active.save.draft
          this.drafts.set(record.id, { record, expected: record.revision - 1 })
        }
      }
      active.chunks.dispose()
      this.active = undefined
    }
    this.renderer.particles.clear()
    this.renderer.clearFireSources()
    this.updatePeers([])
    this.renderer.setLocalAvatar()
    this.ui.room()
    this.view.invalidateLights()
    this.changingWorld = false
    this.openHome()
    if (active?.kind === 'local' && active.save.notice.failed) this.ui.feedback('Der Fortschritt bleibt in dieser Sitzung verfügbar.')
  }

  private fail(detail: string, cause: unknown = detail) {
    this.diagnostics.error('Spiel', cause)
    if (!this.contextLost) this.clearVoyage()
    this.playState.moveTo('error')
    this.ui.error(detail, !this.contextLost || Boolean(this.active))
  }

  private onMenuKey = (event: KeyboardEvent) => {
    if (this.state === 'sailing' && event.code === 'Space' && !event.defaultPrevented &&
      !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
      event.preventDefault()
      event.stopPropagation()
      if (!event.repeat) this.skipVoyage()
      return
    }
    if (event.code === 'F7' && !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey &&
      (this.state === 'playing' || this.state === 'pause' || this.state === 'home' || this.state === 'achievements')) {
      event.preventDefault()
      event.stopPropagation()
      if (!event.repeat) {
        if (this.state === 'achievements') this.closeAchievements()
        else this.openAchievements()
      }
      return
    }
    const close = this.playState.menuKey(event)
    if (close === 'admin') this.closeAdmin()
    else if (close === 'harbor') this.closeHarbor()
    else if (close === 'character-editor') this.closeCharacter()
    else if (close === 'achievements') this.closeAchievements()
  }

  private openAchievements() {
    if (this.applyingUpdate || this.changingWorld || !['playing', 'pause', 'home'].includes(this.state)) return
    const active = this.active
    if (active?.kind === 'local') active.session.achievementTracker?.publish()
    const view = active?.kind === 'online' ? this.onlineJournal ?? { global: readAchievements(undefined) }
      : active?.session.achievementTracker?.view ?? { global: this.localJournal.snapshot() }
    const character = active?.kind === 'online' ? active.online.characterName : avatarName(this.avatar)
    this.ui.achievements.open(view, character, active?.session.name)
    this.playState.moveTo('achievements')
    this.audio.play('ui')
  }

  private closeAchievements() {
    if (this.state !== 'achievements') return
    if (this.active) this.playState.pause()
    else this.openHome()
  }

  private achievementUpdate(view: AchievementView, unlocks: Unlock[]) {
    if (this.state === 'achievements') this.ui.achievements.update(view)
    if (unlocks.length) this.ui.achievements.announce(unlocks)
  }

  private showPause(detail = 'Fang die Maus oder wähle die Ziehsteuerung zum Weiterspielen.', title = 'Pause', held: boolean) {
    const active = this.active
    if (!active) return
    active.session.station = null
    this.ui.pause(active.session, active.online?.avatar ?? this.avatar, title, detail, this.control, this.pointer.supported, held, this.pointer.fullscreenAvailable,
      active.kind === 'local' || active.online.canAdmin)
  }

  private openCharacter(target: CharacterTarget) {
    const active = this.active
    if (this.applyingUpdate || this.changingWorld || this.applyingCharacter ||
      (target === 'game' ? this.state !== 'pause' || !active : this.state !== 'home')) return
    this.characterTarget = target
    const avatar = target === 'lobby' ? this.ui.lobby.avatar : active?.online?.avatar ?? this.avatar
    this.ui.character.open(avatar, active?.session.world.terrain.biome ?? 'temperate')
    this.playState.moveTo('character-editor')
  }

  private closeCharacter(notice?: string) {
    if (this.state !== 'character-editor' || this.applyingCharacter) return
    if (this.active) this.playState.pause()
    else this.playState.moveTo('home')
    this.ui.character.restoreFocus()
    if (notice) this.ui.feedback(notice)
  }

  private applyCharacter(avatar: Avatar) {
    if (this.state !== 'character-editor' || this.applyingCharacter) return
    const online = this.active?.online
    if (online) {
      if (!online.changeAppearance(avatar)) {
        this.ui.character.message('Warte auf die Verbindung zum Mehrspieler-Server.')
        return
      }
      this.applyingCharacter = true
      this.ui.character.busy(true)
      return
    }
    const account = this.characterTarget === 'lobby' && this.ui.lobby.usesAccount
    if (account) {
      this.ui.lobby.setAvatar(avatar)
      this.closeCharacter('Figur für den nächsten Beitritt ausgewählt.')
      return
    }
    const saved = this.setLocalAvatar(avatar)
    this.closeCharacter(saved ? 'Figur übernommen.' : 'Figur übernommen · nur für diese Sitzung.')
  }

  private characterRejected(message: string) {
    this.applyingCharacter = false
    this.ui.character.busy(false)
    this.ui.character.message(message)
  }

  private setLocalAvatar(avatar: Avatar) {
    this.avatar = avatar
    this.ui.localAvatar(avatar)
    return writeAvatar(avatar)
  }

  private openAdmin() {
    const active = this.active
    if (this.state !== 'pause' || !active || this.applyingUpdate || this.changingWorld ||
      (active.kind === 'online' && !active.online.canAdmin)) return
    const { session } = active
    const { biome, width, depth, shape } = session.world.terrain
    this.ui.admin.show(session.name, { seed: session.seed, biome, width, depth, shape }, session.island.environment,
      session.mode === 'collect' ? session.temporaryCreative : undefined)
    this.ui.admin.players.update(active.kind === 'online' ? this.peers : undefined)
    this.playState.moveTo('admin')
  }

  private closeAdmin() {
    if (this.state === 'admin' && !this.changingWorld) this.playState.pause()
  }

  private toggleCreative() {
    const session = this.active?.session
    if (session?.mode !== 'collect') return
    this.administer({ type: 'player-creative', enabled: !session.temporaryCreative })
  }

  private administer(command: IslandAdminCommand) {
    const active = this.active
    const shortcut = this.state === 'playing' && command.type === 'player-creative'
    if ((this.state !== 'admin' && !shortcut) || !active || this.changingWorld || this.applyingUpdate) return
    const { session } = active
    if (active.kind === 'online') {
      const { online } = active
      if (!online.canAdmin) this.adminFeedback('Du hast keine Adminrechte für diese Insel.', true)
      else if (!online.command(command)) this.adminFeedback('Die Inselverwaltung ist gerade nicht erreichbar.', true)
      else if (this.state === 'admin') this.ui.admin.status('Wird übernommen …')
    } else if (command.type === 'island-reset') {
      void this.resetLocalIsland(active, command)
    } else if (command.type === 'player-creative') {
      this.setTemporaryCreative(active, command.enabled)
      this.adminFeedback(creativeStatus(session.temporaryCreative))
    } else if (command.type !== 'player-admin' && command.type !== 'player-teleport') {
      const [changes, detail] = atmosphereEdit(command, session.time)
      session.island.applyAtmosphere(changes)
      this.ui.admin.updateAtmosphere(changes)
      this.ui.admin.status('Speichert …')
      void active.save.flush().then(saved => {
        if (this.active === active && this.state === 'admin') {
          this.ui.admin.status(saved ? detail : active.save.notice.text, !saved)
        }
      })
    }
  }

  private adminFeedback(message: string, error = false) {
    if (this.state === 'admin') this.ui.admin.status(message, error)
    else this.ui.feedback(message)
  }

  private setTemporaryCreative({ session, interaction }: ActiveIsland, enabled: boolean) {
    if (session.setTemporaryCreative(enabled)) {
      this.input.releaseActions()
      interaction.reset()
      this.renderer.resetHeldItem()
      if (this.state === 'inventory') this.ui.updateInventory(session)
      this.updateHud()
    }
    this.ui.admin.setCreative(session.temporaryCreative)
  }

  private async resetLocalIsland(active: LocalIsland, layout: IslandResetSettings) {
    const { local, save, session } = active
    this.changingWorld = true
    this.ui.admin.status('Die Insel wird neu erzeugt …')
    try {
      const replacement = local.regenerate(session, layout)
      const revision = await save.replace(replacement.next, replacement.local.record)
      if (revision === undefined) {
        this.ui.admin.status(save.notice.text || 'Die Insel konnte nicht zurückgesetzt werden.', true)
        return
      }
      if (this.active !== active) return
      this.drafts.delete(session.id)
      this.switchIsland()
      this.begin(replacement.next, 'load', { kind: 'local', revision, local: replacement.local })
      this.arrivalNotice = { title: 'Am Bootssteg', detail: 'Die Insel wurde neu erzeugt.' }
    } catch (error) {
      this.ui.admin.status(error instanceof Error ? error.message : 'Die Insel konnte nicht zurückgesetzt werden.', true)
    } finally {
      this.changingWorld = false
    }
  }

  private blur() {
    this.audio.weather()
    this.fps.reset()
    if (this.state === 'playing') {
      this.playState.pause('Das Spiel wurde beim Verlassen des Fensters pausiert.')
      void this.localSave?.flush()
    } else {
      this.input.clear()
      this.pointer.release()
    }
  }

  private resumeFullscreen() {
    if (this.state !== 'pause' || !this.pointer.fullscreenAvailable || this.contextLost || this.applyingUpdate) return
    // Fullscreen consumes activation, so request the mouse first.
    this.playState.resume('lock')
    void this.pointer.fullscreen().catch(() => this.ui.feedback('Vollbild ist hier nicht verfügbar.'))
  }

  private async openHarbor() {
    const active = this.active
    if (this.state !== 'playing' || !active) return
    const { session } = active
    if (!session.world.dock.atLanding(session.player.pose.position)) {
      this.ui.feedback('Geh zum Ende des Bootsstegs an der Südküste.')
      return
    }
    session.station = null
    this.ui.harbor.open(session)
    this.playState.moveTo('harbor')
    this.audio.play('ui')
    if (active.kind === 'local') {
      this.ui.harbor.destinations(active.local.chart(), false)
      return
    }
    const list = new AbortController()
    this.islandList = list
    try {
      const chart = await islands(active.online.code, list.signal)
      if (!list.signal.aborted) this.ui.harbor.destinations(chart)
    } catch {
      if (!list.signal.aborted) this.ui.harbor.unavailable()
    }
  }

  private closeHarbor() {
    if (this.state === 'harbor') this.playState.pause()
  }

  private startVoyage(destination: Destination, origin: ChartPoint) {
    const active = this.active
    if (this.state !== 'harbor' || !active) return
    const current = active.kind === 'online' ? active.online.code : active.local.record.current
    if ('code' in destination && destination.code === current) return
    if (active.kind === 'online' && !active.online.connected) {
      this.ui.feedback('Die Überfahrt wartet auf die Verbindung zur Insel.')
      return
    }
    const { session } = active
    const { dock, terrain } = session.world
    const { time, weatherTime, windTravel } = islandMoment(active, performance.now())
    const weather = session.weather.sample(weatherTime, time)
    this.voyage = new Voyage(destination, time, dock.moored, origin,
      { ...weather, flash: 0, thunder: undefined }, Math.max(terrain.width, terrain.depth), { time, weatherTime, windTravel: [...windTravel] },
      islandFocus(terrain, dock.moored), this.view.playerCamera(session, 0))
    this.renderer.setLocalAvatar()
    this.renderer.setPeers([])
    this.renderer.particles.clear()
    this.ui.harbor.voyage(this.voyage.title, 'Ablegen', 0)
    this.playState.depart()
    this.audio.play('ui')
    if (active.kind === 'local') {
      const preparation: LocalVoyage = {}
      this.localVoyage = preparation
      preparation.result = this.prepareLocalVoyage(active, this.voyage, preparation).catch(error => ({ error }))
    }
  }

  private skipVoyage() {
    if (this.state !== 'sailing' || !this.voyage || this.voyage.skipping) return
    this.voyage.skipping = true
    this.playState.requestPointer()
  }

  private async prepareLocalVoyage({ local, session }: LocalIsland, voyage: Voyage, preparation: LocalVoyage) {
    const { island, seed } = local.destination(voyage.destination, id)
    // Leave the harbor click handler before initializing a new generator.
    await new Promise<void>(resolve => setTimeout(resolve, 0))
    if (this.localVoyage !== preparation) return
    const saved = seed === undefined ? await this.service.loadIsland(session.id, island.code) : undefined
    if (this.localVoyage !== preparation) return
    const arrival = localArrival(session, island, saved, seed)
    preparation.warm = new VoyageChunks(arrival.world, this.chunkTiming)
    return { arrival, local: local.arrive(island, seed !== undefined), recovered: Boolean(saved?.recovered) }
  }

  private async travelLocal(active: LocalIsland, voyage: Voyage) {
    const { save, session } = active
    const inTransit = () => this.voyage === voyage && this.active === active
    const preparation = this.localVoyage
    try {
      const prepared = await preparation?.result
      if (!inTransit() || !prepared) return
      if ('error' in prepared) throw prepared.error
      const { arrival, local, recovered } = prepared
      const revision = await save.transfer(arrival, local.record)
      if (!inTransit()) return
      if (revision === undefined) throw new Error(save.notice.text || 'Die Inselreise konnte nicht gespeichert werden.')
      this.drafts.delete(session.id)
      this.switchIsland()
      this.begin(arrival, 'load', { kind: 'local', revision, local }, preparation?.warm)
      arrival.achievementTracker?.add('voyages')
      arrival.achievementTracker?.publish()
      if (recovered) this.noticeIslandRecovery()
      this.ui.saving('Gespeichert')
    } catch (error) {
      preparation?.warm?.cancel()
      if (inTransit()) voyage.failure = error instanceof Error ? error.message : 'Die Überfahrt war nicht möglich.'
    }
  }

  private switchIsland() {
    this.ui.achievements.clear()
    this.active?.chunks.dispose()
    this.renderer.particles.clear()
    this.renderer.clearFireSources()
    this.updatePeers([])
    this.view.invalidateLights()
    if (this.voyage) this.voyage.accepted = true
  }

  private updatePeers(peers: readonly Peer[]) {
    this.peers = peers
    this.renderer.setPeers(peers)
    this.ui.islandMap.setPeers(peers)
    if (this.state === 'admin') this.ui.admin.players.update(peers)
  }

  private clearVoyage() {
    this.localVoyage?.warm?.cancel()
    this.localVoyage = undefined
    this.voyage = undefined
    this.renderer.setVoyage()
  }

  private openInventory(station: Vec3 | null = null, chest: Vec3 | null = null) {
    if (this.state !== 'playing' || !this.active) return
    const { session } = this.active
    session.station = station
    session.chest = chest
    if (session.advance(3)) this.localSave?.change()
    this.playState.moveTo('inventory')
    this.ui.showInventory(session, this.control)
    this.audio.play('ui')
  }

  private select(value: number, relative: boolean) {
    if (!this.active) return
    const { session, interaction } = this.active
    session.select(relative ? session.selected + value : value)
    interaction.stopMining()
    this.localSave?.change()
    if (this.state === 'inventory') this.ui.updateInventory(session)
    else this.updateHud()
  }

  private get inventory() { return this.state === 'inventory' ? this.active?.inventory : undefined }

  private toggleGlider() {
    if (!this.active) return
    const { player } = this.active.session
    const result = player.toggleGlider()
    if (result === 'unavailable') {
      this.ui.feedback('Öffne den Schirm in der Luft mit etwas Platz um dich herum.')
      return
    }
    this.ui.feedback(result === 'opened' ? 'Gleitschirm geöffnet.' : 'Gleitschirm eingeklappt.')
    this.updateHud()
  }

  private toggleFly(): boolean {
    if (!this.active) return false
    const { session } = this.active
    if (!session.creative) return false
    session.player.foldGlider()
    session.player.flying = !session.player.flying
    this.ui.feedback(session.player.flying ? 'Flug aktiv. Leertaste steigt, Q sinkt.' : 'Flug beendet.')
    this.updateHud()
    return true
  }

  private setting<K extends keyof Preferences>(key: K, value: Preferences[K]) {
    this.prefs[key] = value
    writePreferences(this.prefs)
    this.ui.preferences(this.prefs)
    if (key === 'volume' || key === 'muted' || key === 'audioLevels') this.audio.configure(this.prefs)
    if (key === 'distance' || key === 'quality' || key === 'shader' || key === 'rayTracing' || key === 'textureFilter' ||
      key === 'antialiasing' || key === 'imageLook' || key === 'textureQuality' || key === 'weatherQuality') this.resize()
    if (key === 'lodQuality') this.renderer.setLodQuality(this.prefs.lodQuality)
    if (key === 'view') {
      this.view.resetCamera()
      if (this.state === 'playing') this.ui.feedback(this.prefs.view === 'third' ? 'Drittperson' : 'Ego-Ansicht')
    }
  }

  private returnToStart() {
    if (!this.active || this.state !== 'pause' || this.applyingUpdate) return
    if (this.active.kind === 'online') {
      this.active.online.command({ type: 'return' })
      return
    }
    this.loading = 'return'
    this.recoveringPose = false
    this.ui.loading('Zum Startpunkt', 'Ein trockener, freier Standort wird gesucht.')
    this.playState.moveTo('loading')
  }

  private ready(active: ActiveIsland, position: Vec3, detailedLanding = false) {
    const { world } = active.session
    const x = chunkOf(position[0])
    const z = chunkOf(position[2])
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!world.contains((x + dx) * SIZE, (z + dz) * SIZE)) continue
        const column = world.columns.get(columnKey(x + dx, z + dz))
        if (!column?.data || ((detailedLanding || !dx && !dz) && column.meshed !== column.revision)) return false
      }
    }
    return true
  }

  private completeLoad(active: ActiveIsland) {
    const { session } = active
    const save = active.kind === 'local' ? active.save : undefined
    const { world, player } = session
    const respawning = this.loading === 'respawn'
    const returning = this.loading === 'return' || respawning
    const initial = returning ? startPose(world).position : player.pose.position
    active.chunks.update(initial, this.prefs.distance)
    if (!this.renderer.islandPresented || !this.ready(active, initial)) return
    if (returning) {
      const pose = session.findReturn()
      if (!pose) {
        const message = 'Am Startpunkt wurde kein freier und trockener Standort gefunden.'
        if (this.recoveringPose || respawning) this.fail(message)
        else this.playState.pause(message)
        return
      }
      player.teleport(pose)
      save?.change()
      if (respawning) {
        session.offshore.reset()
        void save?.flush()
        this.playState.pause(returnMessage(this.respawnCause), 'Zurück am Startpunkt')
        this.respawnCause = undefined
      } else this.playState.pause(returnMessage())
      return
    }
    if (!bodyClear(player.pose.position, world.read)) {
      this.returnToStartFromLoad()
      return
    }
    if (this.loading === 'new') void save?.flush()
    else if (this.drafts.has(session.id)) save?.change()
    else if (save) this.ui.saving('Gespeichert')
    const arrival = this.arrivalNotice
    this.arrivalNotice = undefined
    this.playState.pause(arrival?.detail ?? (active.kind === 'online' && active.legacyPending
      ? LEGACY_INVENTORY : 'Wähle deine Maussteuerung und erkunde die Landschaft.'),
      arrival?.title ?? 'Bereit zum Erkunden')
  }

  private returnToStartFromLoad() {
    this.loading = 'return'
    this.recoveringPose = true
    this.ui.loading('Startpunkt wird gesucht', 'Der gespeicherte Standort ist versperrt.')
  }

  private syncClock({ session, clock }: Pick<OnlineIsland, 'session' | 'clock'>,
    message: Pick<IslandMoment, 'time'> & Partial<IslandMoment> & Pick<Welcome, 'weatherOverride' | 'skyOverride' | 'effectOverride'>, reset = false) {
    const weatherOverride = message.weatherOverride ?? null
    const skyOverride = message.skyOverride ?? null
    const effectOverride = message.effectOverride ?? null
    if (this.state === 'admin') {
      const { weather } = session
      this.ui.admin.updateAtmosphere({
        ...(Math.abs(session.time - message.time) > .5 && { time: message.time }),
        ...(weather.override !== weatherOverride && { weatherOverride }),
        ...(weather.skyOverride !== skyOverride && { skyOverride }),
        ...(weather.effectOverride !== effectOverride && { effectOverride }),
      })
    }
    const moment: IslandMoment = { time: message.time, weatherTime: message.weatherTime ?? 0, windTravel: message.windTravel ?? [0, 0] }
    session.island.moment = moment
    session.island.applyAtmosphere({ weatherOverride, skyOverride, effectOverride })
    clock.receive(moment, performance.now(), reset)
  }

  private updateHud(weather?: string) {
    if (this.state !== 'playing' || !this.active) return
    const { session, interaction } = this.active
    this.ui.hud.render(session, interaction, this.control, this.prefs.tutorial, this.playState.needsPointer)
    this.ui.hud.weather(weather ?? session.weather.sample(session.weatherTime, session.time).label)
    this.ui.harbor.compass(session)
  }

  private frame = (now: number) => {
    requestAnimationFrame(this.frame)
    const elapsed = this.lastFrame ? (now - this.lastFrame) / 1000 : 0
    this.lastFrame = now
    if (document.hidden || this.contextLost) return
    this.diagnostics.begin(this.state, elapsed * 1000, performance.now(), now)
    try {
      this.draw(now, Math.min(.1, elapsed), elapsed)
    } catch (error) {
      if (this.state !== 'error') {
        console.error(error)
        this.fail('Das Spiel wurde durch einen unerwarteten Fehler unterbrochen.', error)
      }
    } finally { this.diagnostics.done() }
  }

  private diagnosticText() {
    const { width, height, shader, imageLook, antialiasing, textureResolution, detailTextureResolution, weatherQuality } = this.renderer.stats
    const { lodQuality, quality, distance, muted, rayTracing, textureFilter } = this.prefs
    const world = this.active?.session.world
    const island = world ? ` | ${this.active?.kind === 'online' ? 'Mehrspieler' : 'Einzelspieler'} · ${biomeName(world.terrain.biome)} · ${world.width} × ${world.depth}` : ''
    const detail = detailTextureResolution ? ` + ${detailTextureResolution} px Nahdetails` : ''
    return this.diagnostics.text(`Client ${CLIENT_VERSION || 'Entwicklung'} | ${width} × ${height} | Grafik ${quality} · Shader ${shader} · Wetterqualität ${weatherQuality} · Geländestrahlen ${rayTracing ? 'an' : 'aus'} · Texturen ${textureResolution} px${detail} · Filter ${textureFilter}× · ${imageLook} · FXAA ${antialiasing ? 'an' : 'aus'} · LOD ${lodQuality} · Detail ${distance} · Ton ${muted ? 'stumm' : 'an'}${island}`)
  }

  private draw(now: number, elapsed: number, realElapsed: number) {
    const freshStats = this.fps.frame(now)
    this.animation += elapsed
    const active = this.active
    if (!active) {
      if (this.state === 'home' && this.preview?.draw(now, elapsed, this.animation, this.reducedMotion.matches, this.markPreviewChunks)) {
        this.ui.homePreparing(false)
        if (this.revealStartup()) this.ui.state('home')
      }
      this.diagnostics.mark('Renderer')
      return
    }
    if (this.state === 'sailing' && this.voyage) return this.drawVoyage(active, this.voyage, now, elapsed, realElapsed)
    const { session, interaction, chunks } = active
    const save = active.kind === 'local' ? active.save : undefined
    if (this.playState.frameMode === 'map') {
      save?.tick(now)
      return
    }
    const { player } = session
    const loading = this.state === 'loading' && !this.changingWorld && !this.applyingUpdate
    if (loading) this.completeLoad(active)
    const frameMode = this.playState.frameMode
    if (!loading && (frameMode === 'play' || frameMode === 'menu')) chunks.update(player.pose.position, this.prefs.distance)
    this.diagnostics.mark('Chunks')
    if (frameMode === 'play' || frameMode === 'menu') {
      save?.tick(now)
      this.diagnostics.mark('Speichern')
    }
    this.playState.advanceFrame(elapsed, dt => this.simulate(active, dt))
    this.diagnostics.mark('Simulation')
    const scene = islandMoment(active, now)
    const weather = session.weather.sample(scene.weatherTime, scene.time)
    if (this.state === 'playing') {
      this.renderer.mark(interaction.hit ?? undefined, interaction.preview, session.world.read,
        this.input.miningHeld ? interaction.progress : 0)
      if (now >= this.hudTime) {
        this.hudTime = now + 85
        this.updateHud(weather.label)
      }
    }
    this.diagnostics.mark('Vorbereitung')
    this.view.draw(active, scene, weather, { now, elapsed, animation: this.animation, playing: this.state === 'playing',
      blend: this.playState.frameBlend, reducedMotion: this.reducedMotion.matches,
      frames: freshStats && this.prefs.debug ? this.fps : undefined })
    this.diagnostics.mark('Renderer')
    if (this.state === 'loading' && !this.changingWorld && !this.applyingUpdate) this.ui.loadingLandscape(this.renderer.hasIslandBackdrop)
  }

  private drawVoyage(active: ActiveIsland, voyage: Voyage, now: number, elapsed: number, realElapsed: number) {
    this.localVoyage?.warm?.update()
    const destinationReady = voyage.accepted || Boolean(voyage.failure)
    const { session } = active
    const { dock, terrain } = session.world
    if (voyage.phase !== 'sea' || destinationReady) active.chunks.update(dock.position, this.prefs.distance)
    this.diagnostics.mark('Chunks')
    const ready = destinationReady && (voyage.skipping || this.renderer.islandPrepared) &&
      this.ready(active, dock.position, !voyage.skipping && !voyage.failure)
    const next = voyage.advance(realElapsed, ready, dock.moored, Math.max(terrain.width, terrain.depth), () => islandFocus(terrain, dock.moored))
    if (next === 'landed' && voyage.skipping) return this.finishVoyage(active, voyage)
    const shot = voyage.berthing
      ? voyage.islandFrame(this.view.playerCamera(session, elapsed), session.player.pose)
      : voyage.islandFrame()
    const { eye, yaw, pitch, progress, arrivalProgress } = shot
    if (next === 'transfer') {
      if (active.kind === 'local') void this.travelLocal(active, voyage)
      else if (!voyage.failure && !active.online.sail(voyage.destination)) voyage.failure = 'Die Verbindung zur Zielinsel ist nicht verfügbar.'
    }
    const name = destinationReady ? active.session.name : voyage.title
    const phase = voyage.phase === 'departure' ? `Abfahrt von ${session.name}` : voyage.phase === 'sea' ?
      voyage.exploring ? 'Horizont absuchen' : 'Auf offener See' : voyage.berthing ? 'Anlegen' :
        voyage.failure ? 'Rückkehr zum Bootssteg' : voyage.exploring ? 'Land in Sicht' : 'Anfahrt zum Bootssteg'
    this.ui.harbor.voyage(name, voyage.skipping ? 'Bootssteg wird geladen …' : phase, progress, voyage.skipping)
    this.renderer.setVoyage(shot, active.online?.avatar ?? this.avatar)
    const scene = islandMoment(active, now)
    const blend = smooth(arrivalProgress)
    const { departureEnvironment: source, departureWeather } = voyage
    const sourceTime = (source.time + voyage.seconds) % DAY_LENGTH
    const daylightShift = (scene.time - sourceTime + DAY_LENGTH * 1.5) % DAY_LENGTH - DAY_LENGTH / 2
    const time = (sourceTime + daylightShift * blend + DAY_LENGTH) % DAY_LENGTH
    const weather = blend ? blendWeather(departureWeather, session.weather.sample(scene.weatherTime, scene.time), blend) : departureWeather
    const environment: IslandMoment = { time, weatherTime: mix(source.weatherTime + voyage.seconds, scene.weatherTime, blend),
      windTravel: [mix(source.windTravel[0] + departureWeather.east * voyage.seconds, scene.windTravel[0], blend),
        mix(source.windTravel[1] + departureWeather.south * voyage.seconds, scene.windTravel[1], blend)] }
    this.view.lightSources(session, now)
    this.view.weatherSound(weather, session, eye, this.animation, !voyage.berthing)
    this.diagnostics.mark('Vorbereitung')
    this.renderer.render(eye, yaw, pitch, time, this.animation, false, elapsed, weather, session.world, environment)
    this.diagnostics.mark('Renderer')
    if (next === 'landed') this.finishVoyage(active, voyage)
  }

  private finishVoyage(active: ActiveIsland, voyage: Voyage) {
    this.renderer.setMooring(active.session.world.dock.moored, voyage.skipping && voyage.failure ? 0 : Math.PI)
    this.clearVoyage()
    this.playState.arrive()
    const arrival = voyage.failure ?? this.arrivalNotice?.detail ??
      (active.kind === 'online' && active.legacyPending ? LEGACY_INVENTORY : `Angekommen auf ${active.session.name}`)
    this.arrivalNotice = undefined
    this.ui.feedback(arrival)
  }

  private noticeIslandRecovery() {
    this.arrivalNotice = { title: 'Am Bootssteg', detail: 'Die Insel wurde wegen eines beschädigten Spielstands neu erzeugt.' }
  }

  private simulate(active: ActiveIsland, dt: number) {
    const { session, interaction } = active
    const movement = this.input.movement()
    const { player } = session
    if (active.kind === 'local') {
      const { changed } = session.island.advance(dt, cell => bodyIntersects(player.pose.position, cell),
        (from, to, block) => this.blockEffects.drift(session, from, to, block))
      if (changed) active.save.change()
    }
    const moved = player.step(movement, dt)
    this.audio.move(player, session.world, movement.fast)
    if (active.kind === 'local') session.achievementTracker?.step(player, dt, player.flying || player.gliding)
    this.view.motion = player.flying ? 'Fly' : player.swimming ? 'Swim' : !player.grounded ? 'Jump'
      : moved > .005 ? movement.fast ? 'Run' : 'Walk' : 'Idle'
    if (session.moved(moved) && active.kind === 'local') active.save.change()
    if (active.kind === 'local') {
      const { healthChanged, hazard } = stepPlayer(session, dt, { onPickup: pickup => this.localPickup(active, pickup) })
      if (healthChanged) active.save.change()
      if (hazard) {
        this.respawnCause = hazard
        this.loading = 'respawn'
        this.ui.loading('Zurück an Land', 'Der Startpunkt wird geladen.')
        this.playState.moveTo('loading')
        return
      }
    }
    this.renderer.particles.update(dt)
    const actions = this.input.actions()
    if (actions.mine || actions.interact) this.view.swing(this.animation)
    if (active.kind === 'online') {
      const previous = interaction.hit
      interaction.aim()
      const hit = interaction.hit
      if (previous && (!hit || previous.block !== hit.block || !sameCell(previous.cell, hit.cell))) interaction.stopMining()
      active.online.step(dt, { ...actions, held: session.creative ? undefined : actions.held,
        slot: session.selected, pose: player.pose, item: session.selectedId, motion: this.view.motion,
        glide: player.glidePose, target: hit?.cell ?? null })
    } else interaction.step(actions, dt)
  }

  private localPickup(active: LocalIsland, pickup: PlayerPickup) {
    if (pickup === 'full') {
      this.ui.feedback('Inventar voll. Das Laub bleibt liegen.')
      return
    }
    active.save.change()
    this.audio.play('pickup')
    if (pickup.bundle.seeds) this.ui.feedback(`${pickup.bundle.seed.name} eingesammelt.`)
    this.updateHud()
  }
}
