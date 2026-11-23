import type { ActiveIsland, IslandOptions } from './active-island'
import { IslandView } from '../render/island-view'
import { HomeShowcase } from './home-showcase'
import { islandFocus, mix, smooth } from './voyage-camera'
import { BlockEffects } from '../render/block-effects'
import { Renderer } from '../render/renderer'
import { OnlineClient, islands, multiplayerAccount, multiplayerAvailable, multiplayerProtocol } from '../multiplayer/client'
import type { OnlineStatus } from '../multiplayer/client'
import { AVATARS } from '../multiplayer/protocol'
import type { Connect, ServerMessage, Welcome } from '../multiplayer/protocol'
import { readPreferences, writePreferences } from '../save/preferences'
import type { Preferences } from '../save/preferences'
import { SaveService } from '../save/save-service'
import { entryOf } from '../save/save-record'
import type { SaveRecord, WorldEntry } from '../save/save-record'
import { SessionSave } from '../save/session-save'
import { ClientUpdates } from '../update/release'
import { storeResume, takeResume } from '../update/resume'
import type { OnlineResume } from '../update/resume'
import { CLIENT_VERSION } from '../update/version'
import { UI } from '../ui/ui'
import type { State } from '../ui/ui'
import { biomeName } from '../world/biomes'
import { ChunkManager } from '../world/chunk-manager'
import type { ChartPoint, Destination } from '../world/sea-chart'
import { creativeStatus } from '../world/island-admin'
import type { IslandAdminCommand, IslandLayout } from '../world/island-admin'
import { chunkOf, columnKey, sameCell } from '../world/grid'
import type { Vec3 } from '../world/grid'
import { World } from '../world/world'
import { advanceWind, blendWeather } from '../world/weather'
import type { IslandMoment } from './island-clock'
import { DAY_LENGTH, timeForSky } from '../world/night-sky'
import { Sound } from './audio'
import { InventoryCommands } from './inventory-commands'
import { FrameStats } from './fps'
import { Fires } from './fire'
import { InputManager } from './input'
import type { Control } from './input'
import { InteractionSystem } from './interaction'
import { LocalIslands, localArrival } from './local-islands'
import { returnMessage } from './offshore'
import type { Hazard } from './offshore'
import { bodyClear, bodyIntersects } from './player'
import { Pointer } from './pointer'
import { Session, startPose } from './session'
import type { Mode } from './session'
import { Voyage } from './voyage'

const STEP = 1 / 60
const MAX_STEPS = 5
const STORAGE_MESSAGE = 'Der Browserspeicher ist nicht verfügbar. Neue Welten bleiben für diese Sitzung spielbar.'
const LEGACY_INVENTORY = 'Dein früheres Inselinventar wartet hier. Mach Platz und tritt der Insel erneut bei, um es zu übernehmen.'
const UPDATE_ATTEMPT = 'wuerfelwild.client-update-attempt'

interface Draft { record: SaveRecord; expected: number }

function id() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
}

export class App {
  private readonly view: IslandView
  private readonly blockEffects: BlockEffects
  private readonly renderer: Renderer
  private readonly ui: UI
  private readonly updates: ClientUpdates
  private readonly input: InputManager
  private readonly pointer: Pointer
  private readonly audio = new Sound()
  private readonly service = new SaveService()
  private readonly fps = new FrameStats()
  private readonly prefs = readPreferences()
  private readonly drafts = new Map<string, Draft>()
  private active?: ActiveIsland
  private connection?: OnlineClient
  private continuation?: OnlineResume
  private applyingUpdate = false
  private updateTimer?: number
  private blockedUpdate?: string
  private islandList?: AbortController
  private voyage?: Voyage
  private lastStrike = 0
  private arrivalNotice?: { title: string; detail: string }
  private respawnCause?: Hazard
  private preview?: HomeShowcase
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  private state: State = 'home'
  private control: Control = 'lock'
  private loading: 'new' | 'load' | 'return' | 'respawn' = 'new'
  private operation = 0
  private lastFrame = 0
  private dt = 0
  private hudTime = 0
  private animation = 0
  private contextLost = false
  private lastState: State = 'home'
  private changingWorld = false
  private recoveringPose = false

  constructor(canvas: HTMLCanvasElement, root: HTMLElement, private onFirstPaint?: () => void) {
    this.renderer = new Renderer(canvas)
    this.blockEffects = new BlockEffects(this.renderer, this.audio)
    this.renderer.setLodQuality(this.prefs.lodQuality)
    this.ui = new UI(root, this.renderer.icon, {
      create: (name, seed, mode) => this.create(name, seed, mode), load: id => void this.load(id),
      connect: profile => this.connect(profile),
      resume: control => this.resume(control), fullscreen: () => this.resumeFullscreen(), releaseMouse: () => this.pause(),
      adminOpen: () => this.openAdmin(), adminClose: () => this.closeAdmin(), administer: command => this.administer(command),
      home: () => void this.home(), save: () => void this.active?.save?.flush(),
      return: () => this.returnToStart(), inventoryClose: () => this.pause(),
      harborClose: () => this.closeHarbor(), sail: (island, origin) => this.startVoyage(island, origin),
      skipVoyage: () => this.skipVoyage(),
      applyUpdate: () => void this.applyUpdate(),
      choose: index => this.select(index, false),
      assign: (slot, id) => this.inventory?.assign(slot, id), move: (from, to) => this.inventory?.move(from, to),
      craft: (index, amount) => this.inventory?.craft(index, amount),
      chest: command => this.inventory?.chest(command),
      setting: (key, value) => this.setting(key, value),
    })
    this.view = new IslandView(this.renderer, this.ui.hud, this.audio, this.prefs)
    this.updates = new ClientUpdates(CLIENT_VERSION, release => {
      this.ui.release(Boolean(release), this.applyingUpdate)
      this.queueUpdate()
    })
    this.input = new InputManager(canvas, {
      look: (dx, dy) => this.active?.session.player.look(dx, dy, this.prefs.sensitivity / 100),
      select: (index, relative) => this.select(index, relative),
      inventory: () => this.openInventory(), harbor: () => void this.openHarbor(),
      fly: trigger => this.toggleFly(trigger === 'key'),
      view: () => this.setting('view', this.prefs.view === 'first' ? 'third' : 'first'),
      blur: () => this.blur(), debug: () => this.setting('debug', !this.prefs.debug),
      releasedMine: () => this.active?.interaction.stopMining(),
    })
    this.pointer = new Pointer(canvas, () => this.play('lock'), () => {
      if (this.state === 'playing' && this.control === 'lock') {
        this.pause()
        this.ui.pointerRequired(this.pointer.fullscreenAvailable)
      } else if (this.state === 'pause') this.ui.pointerReleased(this.pointer.fullscreenAvailable)
    }, () => {
      if (this.state !== 'pause' && this.state !== 'inventory') return
      this.control = 'lock'
      this.pause()
      this.ui.pointerRequired(this.pointer.fullscreenAvailable, 'Der Browser hat den Mausfang abgelehnt. Mit Enter oder Klick auf Fortsetzen erneut versuchen.')
    }, () => this.ui.feedback('Die Tastensperre für Esc wurde abgelehnt.'), this.onEscape)
    this.control = this.pointer.supported ? 'lock' : 'drag'
    this.ui.preferences(this.prefs)
    void Promise.all([multiplayerAvailable(), multiplayerAccount()]).then(([available, account]) => {
      const join = this.ui.lobby.available(available, account)
      if (join) this.connect(join, true)
    })
    this.audio.configure(this.prefs.volume, this.prefs.muted)
    window.addEventListener('resize', this.resize)
    window.addEventListener('online', () => {
      this.connection?.reconnect()
      void this.updates.check()
      this.queueUpdate()
    })
    window.visualViewport?.addEventListener('resize', this.resize)
    document.addEventListener('visibilitychange', () => { this.lastFrame = 0 })
    window.addEventListener('keydown', this.onEscape, true)
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault()
      this.lastState = this.state
      this.contextLost = true
      this.fail('Der Grafikkontext wurde unterbrochen. Bei einer Wiederherstellung erscheint das Pausenmenü. Du kannst auch die Seite neu laden.')
      void this.active?.save?.flush()
    })
    canvas.addEventListener('webglcontextrestored', () => {
      this.contextLost = false
      this.resize()
      if (this.state === 'home') return
      if (this.lastState === 'loading' && this.active) this.stateTo('loading')
      else if (this.lastState === 'sailing' && this.voyage) this.stateTo('sailing')
      else if (this.active) this.pause('Die Grafik wurde wiederhergestellt.')
      else this.openHome()
    })
    this.resize()
    this.openHome()
    this.updates.start()
    this.continueAfterUpdate()
    requestAnimationFrame(this.frame)
  }

  private resize = () => {
    if (!this.contextLost) this.renderer.resize(this.prefs.quality, this.prefs.distance)
  }

  private stateTo(state: State, keepPointer = false) {
    if (state !== 'harbor') {
      this.islandList?.abort()
      this.islandList = undefined
    }
    if (state !== 'inventory' && this.active?.session.chest) {
      this.active.online?.command({ type: 'chest-close' })
      this.active.session.closeChest()
    }
    this.state = state
    this.dt = 0
    if (state !== 'home') this.revealStartup()
    this.ui.state(state)
    if (state === 'playing') return
    if (state !== 'sailing') this.audio.weather()
    this.input.activate(null)
    this.view.motion = 'Idle'
    this.connection?.suspend()
    this.active?.interaction.reset()
    if (state !== 'sailing' && !keepPointer) this.pointer.release()
    this.renderer.mark()
    this.renderer.resetHeldItem()
  }

  private openHome() {
    this.stateTo('home')
    if (!this.preview) {
      this.ui.homePreparing(true)
      this.preview = new HomeShowcase(this.renderer, id, error => {
        this.preview?.dispose()
        this.preview = undefined
        this.fail(error)
      })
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
    if (this.contextLost || this.changingWorld || this.voyage || this.state === 'loading' || this.state === 'sailing' || this.state === 'admin' ||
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
    const online = active?.online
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
      this.stateTo('loading')
      frozen = true
      if (active?.save) {
        if (!await active.save.flush()) throw new Error('Das Update wartet, bis deine Welt gespeichert werden kann.')
        this.drafts.delete(active.session.id)
      }
      for (const [id, draft] of this.drafts) {
        await this.service.put(draft.record, draft.expected)
        this.drafts.delete(id)
      }
      if (active?.online) {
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
      if (frozen && active) this.pause(detail)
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
    this.begin(new Session(fresh, name || 'Meine Welt', seed || fresh.slice(0, 8), mode), 0, 'new')
  }

  private async load(id: string, flying = false, automatic = false) {
    if (this.state !== 'home' || this.applyingUpdate) return
    if (!automatic) this.audio.activate()
    const operation = ++this.operation
    this.ui.loading('Welt wird geladen', 'Der Spielstand wird geprüft.')
    this.stateTo('loading')
    try {
      const draft = this.drafts.get(id)
      const record = draft?.record ?? await this.service.load(id)
      if (operation !== this.operation) return
      const session = new Session(id, record.name, record.seed, record.mode, record)
      session.player.flying = flying && session.mode === 'free'
      const local = record.expedition ? new LocalIslands(record.expedition) : undefined
      this.begin(session, draft?.expected ?? record.revision, 'load', { local })
    } catch (error) {
      if (operation === this.operation) this.fail(error instanceof Error ? error.message : 'Die Welt konnte nicht geladen werden.')
    }
  }

  private connect(profile: Connect, automatic = false) {
    if (this.state !== 'home' || this.applyingUpdate) return
    if (!automatic) this.audio.activate()
    this.ui.loading('Raum wird geöffnet', 'Verbindung zum Mehrspieler-Server wird aufgebaut.')
    this.stateTo('loading')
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
    this.input.releaseActions()
    this.active?.interaction.stopMining()
    if (this.active?.session.temporaryCreative) {
      this.setTemporaryCreative(this.active, false)
      if (this.state === 'admin') this.ui.admin.status('Creative wurde beim Verbindungsabbruch beendet.')
    }
    this.renderer.setPeers([])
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
      const id = `online-${message.code}`
      const active = this.active
      const sameIsland = active?.online === connection && active.session.id === id
      const islandRevision = message.islandRevision ?? 0
      const reset = message.reset || (sameIsland && islandRevision !== (active.islandRevision ?? 0))
      if (sameIsland && !reset && active.session.seed === message.seed &&
        active.session.world.terrain.version === message.generator && active.session.mode === message.mode &&
        active.session.world.terrain.biomeOverride === message.biome &&
        (message.width === undefined || active.session.world.width === message.width) &&
        (message.shape === undefined || active.session.world.terrain.shape === message.shape)) {
        this.refreshOnline(active, message)
        return
      }
      const world = new World(id, message.seed, message.deltas, message.generator, false, undefined, message.width, message.shape, message.biome)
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
      this.syncClock(session, message, true)
      session.tutorial = 5
      this.lastStrike = 0
      this.switchIsland()
      this.begin(session, 0, 'load', { online: connection, legacyPending: message.legacyPending, islandRevision })
      if (reset) this.arrivalNotice = { title: 'Am Bootssteg', detail: 'Die Insel wurde neu erzeugt.' }
      this.ui.room(message.code, 1, session.mode)
      this.ui.lobby.remember(message.code)
      return
    }
    if (message.type === 'sail-refused') {
      if (this.voyage) this.voyage.failure = message.message
      return
    }
    const session = this.active?.session
    if (!session || this.active?.online !== connection) return
    if (message.type === 'admin-result') {
      if (message.success && message.creative !== undefined) this.setTemporaryCreative(this.active, message.creative)
      if (this.state === 'admin') this.ui.admin.status(message.message, !message.success)
      else this.ui.feedback(message.message)
    } else if (message.type === 'state') {
      this.syncClock(session, message)
      this.ui.room(connection.code, message.peers.length, session.mode)
      if (!this.voyage) this.renderer.setPeers(message.peers.filter(peer => peer.id !== connection.id))
      const strike = message.peers.find(peer => peer.id === connection.id)?.strike ?? 0
      if (strike > this.lastStrike && this.state === 'playing') this.view.swing(this.animation)
      this.lastStrike = strike
    } else if (message.type === 'block') {
      const old = session.world.read(...message.cell)
      session.world.applyRemote(...message.cell, message.block)
      this.blockEffects.remote(session, message, old, this.active.interaction.hit, this.state === 'playing')
    } else if (message.type === 'water') {
      for (const change of message.changes) session.world.applyFlow(...change)
    } else if (message.type === 'fire') {
      session.fire.replace(message.fires)
      this.view.invalidateLights()
    } else if (message.type === 'player') {
      session.character.restore(message.player)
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
      const interaction = this.active.interaction
      interaction.progress = this.input.miningHeld && message.slot === session.selected &&
        message.target?.every((coordinate, axis) => coordinate === interaction.hit?.cell[axis]) ? message.progress : 0
    } else if (message.type === 'return') {
      session.player.teleport(message.pose)
      session.station = null
      this.loading = 'load'
      this.arrivalNotice = { title: 'Zurück am Startpunkt', detail: returnMessage(message.cause) }
      this.ui.loading('Zurück an Land', 'Der Startpunkt wird geladen.')
      this.stateTo('loading')
    } else if (message.type === 'notice' && (this.state === 'playing' || this.state === 'inventory')) this.ui.feedback(message.message)
  }

  private refreshOnline(active: ActiveIsland, message: Welcome) {
    const { session, interaction } = active
    this.setTemporaryCreative(active, false)
    session.world.refreshReplica(message.deltas)
    session.fire.replace(message.fires)
    this.syncClock(session, message, true)
    session.station = null
    session.closeChest()
    active.legacyPending = message.legacyPending
    if (message.player) session.character.restore(message.player)
    if (!bodyClear(session.player.pose.position, session.world.read)) session.player.teleport(message.pose)
    interaction.reset()
    this.input.releaseActions()
    this.lastStrike = 0
    this.view.invalidateLights()
    if (this.state === 'playing') active.online?.command({ type: 'resume' })
    if (this.state === 'inventory') this.ui.updateInventory(session)
    this.updateHud()
  }

  private begin(session: Session, revision: number, loading: 'new' | 'load', options: IslandOptions = {}) {
    const { online, legacyPending, islandRevision } = options
    const local = online ? undefined : options.local ?? LocalIslands.start(session)
    this.preview?.dispose()
    this.preview = undefined
    this.renderer.setIsland(session.world)
    this.renderer.setMooring(session.world.dock.moored)
    this.loading = loading
    this.view.beginIsland()
    this.arrivalNotice = undefined
    this.recoveringPose = false
    const chunks = new ChunkManager(session.world, this.renderer, error => this.fail(error))
    const interaction = new InteractionSystem(session, {
      notice: message => this.ui.feedback(message),
      changed: (cell, face, id, placed) => {
        this.view.swing(this.animation)
        this.blockEffects.local(session, cell, face, id, placed, interaction.hit)
        this.active?.save?.change()
        this.updateHud()
      },
      fireChanged: (cell, lit) => {
        this.view.swing(this.animation)
        if (lit) {
          this.renderer.particles.burst(cell, [0, 1, 0], '#ffa64d', true)
        }
        this.audio.play(lit ? 'fire' : 'place')
        this.view.invalidateLights()
        this.active?.save?.change()
        this.updateHud()
      },
      useStation: cell => this.openInventory(cell),
      useChest: cell => this.openInventory(null, cell),
      barrierChanged: () => {
        this.view.swing(this.animation)
        this.audio.play('place')
        this.active?.save?.change()
      },
    })
    const save = online ? undefined : new SessionSave(session, this.service, revision, notice => {
      if (this.active?.session === session) this.ui.saving(notice.text, notice.failed)
    }, local?.record)
    const inventory = new InventoryCommands(session, this.ui, this.audio, save, online)
    this.active = { session, chunks, interaction, inventory, save, local, online, legacyPending, islandRevision }
    this.ui.room()
    this.ui.saving('')
    if (this.voyage) return
    this.ui.loading('Landschaft entsteht', `${biomeName(session.world.terrain.biome)} · Seed ${session.seed}`)
    this.stateTo('loading')
  }

  private async home() {
    if (this.changingWorld || this.applyingUpdate) return
    this.changingWorld = true
    this.operation++
    this.clearVoyage()
    this.connection?.close()
    this.connection = undefined
    this.continuation = undefined
    this.ui.network()
    const active = this.active
    if (active) {
      const validPose = !(this.recoveringPose && this.state === 'error')
      this.ui.loading('Zurück zur Weltübersicht', validPose && active.save ? 'Der aktuelle Stand wird gespeichert.' : 'Die Weltübersicht wird geöffnet.')
      this.stateTo('loading')
      if (validPose && active.save) {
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
    this.renderer.setPeers([])
    this.renderer.setLocalAvatar()
    this.ui.room()
    this.view.invalidateLights()
    this.changingWorld = false
    this.openHome()
    if (active?.save?.notice.failed) this.ui.feedback('Der Fortschritt bleibt in dieser Sitzung verfügbar.')
  }

  private fail(detail: string) {
    if (!this.contextLost) this.clearVoyage()
    this.stateTo('error')
    this.ui.error(detail, !this.contextLost || Boolean(this.active))
  }

  private onEscape = (event: KeyboardEvent) => {
    if ((event.key !== 'Escape' && event.code !== 'Escape') || event.defaultPrevented) return
    if (this.state !== 'playing' && this.state !== 'pause' && this.state !== 'inventory' &&
      this.state !== 'harbor' && this.state !== 'admin') return
    event.preventDefault()
    event.stopPropagation()
    if (event.repeat) return
    if (this.state === 'pause') this.resume(this.control)
    else if (this.state === 'admin') this.closeAdmin()
    else if (this.state === 'harbor') this.closeHarbor()
    else this.pause(undefined, undefined, this.state === 'playing' && this.control === 'lock')
  }

  private pause(detail = 'Fang die Maus oder wähle die Ziehsteuerung zum Weiterspielen.', title = 'Pause', keepPointer = false) {
    if (!this.active || this.contextLost) return
    this.active.session.station = null
    const held = keepPointer && this.pointer.active
    this.ui.pause(this.active.session, title, detail, this.control, this.pointer.supported, held, this.pointer.fullscreenAvailable,
      this.active.online?.canAdmin ?? true)
    this.stateTo('pause', held)
  }

  private openAdmin() {
    const active = this.active
    if (this.state !== 'pause' || !active || this.applyingUpdate || this.changingWorld ||
      (active.online && !active.online.canAdmin)) return
    const { session } = active
    const { biome, width, shape } = session.world.terrain
    this.ui.admin.show(session.name, { seed: session.seed, biome, width, shape }, session.time, session.weather.override, session.weather.skyOverride,
      session.mode === 'collect' ? session.temporaryCreative : undefined)
    this.stateTo('admin')
  }

  private closeAdmin() {
    if (this.state === 'admin' && !this.changingWorld) this.pause()
  }

  private administer(command: IslandAdminCommand) {
    const active = this.active
    if (this.state !== 'admin' || !active || this.changingWorld) return
    const { session, save, online } = active
    if (online) {
      if (online.canAdmin && online.command(command)) this.ui.admin.status('Wird übernommen …')
      else this.ui.admin.status('Die Inselverwaltung ist gerade nicht erreichbar.', true)
    } else if (command.type === 'island-reset') {
      void this.resetLocalIsland(active, command)
    } else if (command.type === 'player-creative') {
      this.setTemporaryCreative(active, command.enabled)
      this.ui.admin.status(creativeStatus(session.temporaryCreative))
    } else {
      const detail = command.type === 'island-sky' ? 'Himmel übernommen.' :
        command.type === 'island-time' ? 'Tageszeit übernommen.' : 'Wetter übernommen.'
      if (command.type === 'island-time') session.time = command.time
      else if (command.type === 'island-weather') session.weather.setOverride(command.weather)
      else {
        session.weather.skyOverride = command.sky
        session.time = timeForSky(session.time, command.sky)
        this.ui.admin.setSky(command.sky, session.time)
      }
      this.ui.admin.status(detail)
      save?.change()
    }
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

  private async resetLocalIsland(active: ActiveIsland, layout: IslandLayout) {
    const { local, save, session } = active
    if (!local || !save) return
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
      this.begin(replacement.next, revision, 'load', { local: replacement.local })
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
      this.pause('Das Spiel wurde beim Verlassen des Fensters pausiert.')
      void this.active?.save?.flush()
    } else {
      this.input.clear()
      this.pointer.release()
    }
  }

  private resume(control: Control) {
    if (!this.active || this.contextLost || this.applyingUpdate || (this.state !== 'pause' && this.state !== 'inventory')) return
    this.audio.activate()
    this.audio.play('ui')
    if (control === 'drag') {
      this.pointer.release()
      this.play(control)
    } else if (this.pointer.active) {
      this.play(control)
    } else {
      this.pointer.request()
    }
  }

  private resumeFullscreen() {
    if (this.state !== 'pause' || !this.pointer.fullscreenAvailable || this.contextLost || this.applyingUpdate) return
    // Fullscreen consumes activation, so request the mouse first.
    this.resume('lock')
    void this.pointer.fullscreen().catch(() => this.ui.feedback('Vollbild ist hier nicht verfügbar.'))
  }

  private play(control: Control) {
    const active = this.active
    if (!active || this.contextLost || this.voyage ||
      (this.state !== 'pause' && this.state !== 'inventory' && this.state !== 'sailing')) return
    active.session.station = null
    active.online?.command({ type: 'resume' })
    this.control = control
    this.stateTo('playing')
    this.input.activate(control)
    this.updateHud()
  }

  private async openHarbor() {
    if (this.state !== 'playing' || !this.active) return
    const { online, local, session } = this.active
    if (!session.world.dock.atLanding(session.player.pose.position)) {
      this.ui.feedback('Geh zum Ende des Bootsstegs an der Südküste.')
      return
    }
    session.station = null
    this.ui.harbor.open(session)
    this.stateTo('harbor')
    this.audio.play('ui')
    if (local) {
      this.ui.harbor.destinations(local.chart(), false)
      return
    }
    if (!online) return
    const list = new AbortController()
    this.islandList = list
    try {
      const chart = await islands(online.code, list.signal)
      if (!list.signal.aborted) this.ui.harbor.destinations(chart)
    } catch {
      if (!list.signal.aborted) this.ui.harbor.unavailable()
    }
  }

  private closeHarbor() {
    if (this.state === 'harbor') this.pause()
  }

  private startVoyage(destination: Destination, origin: ChartPoint) {
    const active = this.active
    if (this.state !== 'harbor' || !active) return
    const current = active.online?.code ?? active.local?.record.current
    if ('code' in destination && destination.code === current) return
    if (active.online && !active.online.connected) {
      this.ui.feedback('Die Überfahrt wartet auf die Verbindung zur Insel.')
      return
    }
    const { session } = active
    const { dock, terrain } = session.world
    const { time, weatherTime, windTravel } = active.online ? session.onlineClock.sample(performance.now(), session.weather) : session
    const weather = session.weather.sample(weatherTime, time)
    this.voyage = new Voyage(destination, time, dock.moored, origin,
      { ...weather, flash: 0, thunder: undefined }, terrain.width, { time, weatherTime, windTravel: [...windTravel] },
      islandFocus(terrain, dock.moored), this.view.playerCamera(session, 0))
    this.renderer.setLocalAvatar()
    this.renderer.setPeers([])
    this.renderer.particles.clear()
    this.ui.harbor.voyage(this.voyage.title, 'Ablegen', 0)
    this.stateTo('sailing')
    this.audio.play('ui')
  }

  private skipVoyage() {
    if (this.state !== 'sailing' || !this.voyage || this.voyage.skipping) return
    this.voyage.skipping = true
    // This click can restore mouse capture for immediate play at the pier.
    if (this.control === 'lock') this.pointer.request()
  }

  private async travelLocal(active: ActiveIsland, voyage: Voyage) {
    const { local, save, session } = active
    if (!local || !save) return
    const inTransit = () => this.voyage === voyage && this.active === active
    try {
      const { island, seed } = local.destination(voyage.destination, id)
      const saved = seed === undefined ? await this.service.loadIsland(session.id, island.code) : undefined
      if (!inTransit()) return
      const arrival = localArrival(session, island, saved, seed)
      const next = local.arrive(island, seed !== undefined)
      const revision = await save.transfer(arrival, next.record)
      if (!inTransit()) return
      if (revision === undefined) throw new Error(save.notice.text || 'Die Inselreise konnte nicht gespeichert werden.')
      this.drafts.delete(session.id)
      this.switchIsland()
      this.begin(arrival, revision, 'load', { local: next })
      this.ui.saving('Gespeichert')
    } catch (error) {
      if (inTransit()) voyage.failure = error instanceof Error ? error.message : 'Die Überfahrt war nicht möglich.'
    }
  }

  private switchIsland() {
    this.active?.chunks.dispose()
    this.renderer.particles.clear()
    this.renderer.clearFireSources()
    this.renderer.setPeers([])
    this.view.invalidateLights()
    if (this.voyage) this.voyage.accepted = true
  }

  private clearVoyage() {
    this.voyage = undefined
    this.renderer.setVoyage()
  }

  private openInventory(station: Vec3 | null = null, chest: Vec3 | null = null) {
    if (this.state !== 'playing' || !this.active) return
    const { session, save } = this.active
    session.station = station
    session.chest = chest
    if (session.advance(3)) save?.change()
    this.stateTo('inventory')
    this.ui.showInventory(session, this.control)
    this.audio.play('ui')
  }

  private select(value: number, relative: boolean) {
    if (!this.active) return
    const { session, save, interaction } = this.active
    session.select(relative ? session.selected + value : value)
    interaction.stopMining()
    save?.change()
    if (this.state === 'inventory') this.ui.updateInventory(session)
    else this.updateHud()
  }

  private get inventory() { return this.state === 'inventory' ? this.active?.inventory : undefined }

  private toggleFly(showUnavailable: boolean): boolean {
    if (!this.active) return false
    const { session } = this.active
    if (!session.creative) {
      if (showUnavailable) this.ui.feedback('Fliegen ist im freien Bauen verfügbar.')
      return false
    }
    session.player.flying = !session.player.flying
    this.ui.feedback(session.player.flying ? 'Flug aktiv. Leertaste steigt, Q sinkt.' : 'Flug beendet.')
    this.updateHud()
    return true
  }

  private setting<K extends keyof Preferences>(key: K, value: Preferences[K]) {
    this.prefs[key] = value
    writePreferences(this.prefs)
    this.ui.preferences(this.prefs)
    if (key === 'volume' || key === 'muted') this.audio.configure(this.prefs.volume, this.prefs.muted)
    if (key === 'distance' || key === 'quality') this.resize()
    if (key === 'lodQuality') this.renderer.setLodQuality(this.prefs.lodQuality)
    if (key === 'view') {
      this.view.resetCamera()
      if (this.state === 'playing') this.ui.feedback(this.prefs.view === 'third' ? 'Drittperson' : 'Ego-Ansicht')
    }
  }

  private returnToStart() {
    if (!this.active || this.state !== 'pause' || this.applyingUpdate) return
    if (this.active.online) {
      this.active.online.command({ type: 'return' })
      return
    }
    this.loading = 'return'
    this.recoveringPose = false
    this.ui.loading('Zum Startpunkt', 'Ein trockener, freier Standort wird gesucht.')
    this.stateTo('loading')
  }

  private ready(active: ActiveIsland, position: Vec3) {
    const { world } = active.session
    const x = chunkOf(position[0])
    const z = chunkOf(position[2])
    const min = chunkOf(world.min), max = chunkOf(world.max)
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (x + dx < min || x + dx > max || z + dz < min || z + dz > max) continue
        const column = world.columns.get(columnKey(x + dx, z + dz))
        if (!column?.data || (!dx && !dz && column.meshed !== column.revision)) return false
      }
    }
    return true
  }

  private completeLoad(active: ActiveIsland) {
    const { session, save } = active
    const { world, player } = session
    const respawning = this.loading === 'respawn'
    const returning = this.loading === 'return' || respawning
    const initial = returning ? startPose(world).position : player.pose.position
    active.chunks.update(initial, this.prefs.distance)
    if (!this.ready(active, initial)) return
    if (returning) {
      const pose = session.findReturn()
      if (!pose) {
        const message = 'Am Startpunkt wurde kein freier und trockener Standort gefunden.'
        if (this.recoveringPose || respawning) this.fail(message)
        else this.pause(message)
        return
      }
      player.teleport(pose)
      save?.change()
      if (respawning) {
        session.offshore.reset()
        void save?.flush()
        this.pause(returnMessage(this.respawnCause), 'Zurück am Startpunkt')
        this.respawnCause = undefined
      } else this.pause(returnMessage())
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
    this.pause(arrival?.detail ?? (active.legacyPending ? LEGACY_INVENTORY : 'Wähle deine Maussteuerung und erkunde die Landschaft.'),
      arrival?.title ?? 'Bereit zum Erkunden')
  }

  private returnToStartFromLoad() {
    this.loading = 'return'
    this.recoveringPose = true
    this.ui.loading('Startpunkt wird gesucht', 'Der gespeicherte Standort ist versperrt.')
  }

  private syncClock(session: Session,
    message: Pick<IslandMoment, 'time'> & Partial<IslandMoment> & Pick<Welcome, 'weatherOverride' | 'skyOverride'>, reset = false) {
    const sky = message.skyOverride ?? null
    if (this.state === 'admin' && (session.weather.skyOverride !== sky || Math.abs(session.time - message.time) > .5)) {
      this.ui.admin.setSky(sky, message.time)
    }
    session.time = message.time
    session.weatherTime = message.weatherTime ?? 0
    session.windTravel = message.windTravel ?? [0, 0]
    session.weather.setOverride(message.weatherOverride ?? null)
    session.weather.skyOverride = sky
    session.onlineClock.receive({ time: session.time, weatherTime: session.weatherTime, windTravel: session.windTravel }, performance.now(), reset)
  }

  private updateHud(weather?: string) {
    if (this.state !== 'playing' || !this.active) return
    const { session, interaction } = this.active
    this.ui.hud.render(session, interaction, this.control, this.prefs.tutorial)
    this.ui.hud.weather(weather ?? session.weather.sample(session.weatherTime, session.time).label)
    this.ui.harbor.compass(session)
  }

  private frame = (now: number) => {
    requestAnimationFrame(this.frame)
    const elapsed = this.lastFrame ? (now - this.lastFrame) / 1000 : 0
    this.lastFrame = now
    if (document.hidden || this.contextLost) return
    try {
      this.draw(now, Math.min(.1, elapsed), elapsed)
    } catch (error) {
      if (this.state !== 'error') {
        console.error(error)
        this.fail('Das Spiel wurde durch einen unerwarteten Fehler unterbrochen.')
      }
    }
  }

  private draw(now: number, elapsed: number, realElapsed: number) {
    const freshStats = this.fps.frame(now)
    this.animation += elapsed
    const active = this.active
    if (!active) {
      if (this.state === 'home' && this.preview?.draw(now, elapsed, this.animation, this.reducedMotion.matches)) {
        this.ui.homePreparing(false)
        if (this.revealStartup()) this.ui.state('home')
      }
      return
    }
    if (this.state === 'sailing' && this.voyage) return this.drawVoyage(active, this.voyage, now, elapsed, realElapsed)
    const { session, interaction, chunks, save, online } = active
    const { player } = session
    if (this.state === 'loading' && !this.changingWorld && !this.applyingUpdate) this.completeLoad(active)
    if (this.state === 'playing' || this.state === 'pause' || this.state === 'inventory' || this.state === 'admin') {
      chunks.update(player.pose.position, this.prefs.distance)
      save?.tick(now)
    }
    if (this.state === 'playing') this.simulate(active, elapsed)
    const scene = online ? session.onlineClock.sample(now, session.weather) : session
    const weather = session.weather.sample(scene.weatherTime, scene.time)
    if (this.state === 'playing') {
      this.renderer.mark(interaction.hit ?? undefined, interaction.preview, session.world.read,
        this.input.miningHeld ? interaction.progress : 0)
      if (now >= this.hudTime) {
        this.hudTime = now + 85
        this.updateHud(weather.label)
      }
    }
    this.view.draw(active, scene, weather, { now, elapsed, animation: this.animation, playing: this.state === 'playing',
      fps: freshStats && this.prefs.debug ? this.fps.fps : undefined })
  }

  private drawVoyage(active: ActiveIsland, voyage: Voyage, now: number, elapsed: number, realElapsed: number) {
    const destinationReady = voyage.accepted || Boolean(voyage.failure)
    const { session } = active
    const { dock, terrain } = session.world
    if (voyage.phase !== 'sea' || destinationReady) active.chunks.update(dock.position, this.prefs.distance)
    const ready = destinationReady && (voyage.skipping || this.renderer.islandPrepared) && this.ready(active, dock.position)
    const next = voyage.advance(realElapsed, ready, dock.moored, terrain.width, () => islandFocus(terrain, dock.moored))
    if (next === 'landed' && voyage.skipping) return this.finishVoyage(active, voyage)
    const shot = voyage.berthing
      ? voyage.islandFrame(this.view.playerCamera(session, elapsed), session.player.pose)
      : voyage.islandFrame()
    const { eye, yaw, pitch, progress, arrivalProgress } = shot
    if (next === 'transfer') {
      active.chunks.update(eye, this.prefs.distance)
      if (active.local) void this.travelLocal(active, voyage)
      else if (!voyage.failure && !active.online?.sail(voyage.destination)) voyage.failure = 'Die Verbindung zur Zielinsel ist nicht verfügbar.'
    }
    const name = destinationReady ? active.session.name : voyage.title
    const phase = voyage.phase === 'departure' ? `Abfahrt von ${session.name}` : voyage.phase === 'sea' ?
      voyage.exploring ? 'Horizont absuchen' : 'Auf offener See' : voyage.berthing ? 'Anlegen' :
        voyage.failure ? 'Rückkehr zum Bootssteg' : voyage.exploring ? 'Land in Sicht' : 'Anfahrt zum Bootssteg'
    this.ui.harbor.voyage(name, voyage.skipping ? 'Bootssteg wird geladen …' : phase, progress, voyage.skipping)
    this.renderer.setVoyage(shot, active.online?.avatar ?? AVATARS[0].id)
    const scene = active.online ? session.onlineClock.sample(now, session.weather) : session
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
    this.view.weatherSound(weather, session.world, eye, false, this.animation)
    this.renderer.render(eye, yaw, pitch, time, this.animation, false, elapsed, weather, session.world, environment)
    if (next === 'landed') this.finishVoyage(active, voyage)
  }

  private finishVoyage(active: ActiveIsland, voyage: Voyage) {
    this.renderer.setMooring(active.session.world.dock.moored, voyage.skipping && voyage.failure ? 0 : Math.PI)
    this.clearVoyage()
    const dragging = !this.pointer.active
    if (dragging) this.pointer.release()
    const fallback = dragging && this.control === 'lock'
    this.play(dragging ? 'drag' : 'lock')
    const arrival = voyage.failure ?? (active.legacyPending ? LEGACY_INVENTORY : `Angekommen auf ${active.session.name}`)
    this.ui.feedback(fallback ? `${arrival} · Mit Ziehen umsehen` : arrival)
  }

  private simulate(active: ActiveIsland, elapsed: number) {
    const { session, interaction, save, online } = active
    this.dt = Math.min(this.dt + elapsed, STEP * MAX_STEPS)
    for (let index = 0; index < MAX_STEPS && this.dt >= STEP && this.state === 'playing'; index++) {
      this.dt -= STEP
      const movement = this.input.movement()
      const { player } = session
      if (!online) {
        const { changed } = session.island.advance(STEP, cell => bodyIntersects(player.pose.position, cell),
          (from, to, block) => this.blockEffects.drift(session, from, to, block))
        if (changed) save?.change()
      }
      const moved = player.step(movement, STEP)
      this.view.motion = player.flying ? 'Fly' : player.swimming ? 'Swim' : !player.grounded ? 'Jump'
        : moved > .005 ? movement.fast ? 'Run' : 'Walk' : 'Idle'
      if (session.moved(moved)) save?.change()
      if (!online && session.stepHazards(STEP)) save?.change()
      if (!online && !session.creative && session.offshore.health === 0) {
        this.respawnCause = session.inLava ? 'lava' : 'sea'
        this.loading = 'respawn'
        this.ui.loading('Zurück an Land', 'Der Startpunkt wird geladen.')
        this.stateTo('loading')
        break
      }
      if (!online) {
        session.windTravel = advanceWind(session.windTravel, session.weatherTime, STEP, session.weather)
        session.time = (session.time + STEP) % DAY_LENGTH
        session.weatherTime += STEP
      }
      this.renderer.particles.update(STEP)
      const actions = this.input.actions()
      if (actions.mine || actions.interact) this.view.swing(this.animation)
      if (online) {
        const previous = interaction.hit
        interaction.aim()
        const hit = interaction.hit
        if (previous && (!hit || previous.block !== hit.block || !sameCell(previous.cell, hit.cell))) interaction.stopMining()
        online.step(STEP, { ...actions, held: session.creative ? undefined : actions.held,
          slot: session.selected, pose: player.pose, item: session.selectedId, motion: this.view.motion, target: interaction.hit?.cell ?? null })
      } else interaction.step(actions, STEP)
    }
  }
}
