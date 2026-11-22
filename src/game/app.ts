import { Renderer, DAY_LENGTH } from '../render/renderer'
import { OnlineClient, multiplayerAvailable } from '../multiplayer/client'
import { AVATARS } from '../multiplayer/protocol'
import type { Connect, Motion, ServerMessage } from '../multiplayer/protocol'
import { readPreferences, writePreferences } from '../save/preferences'
import type { Preferences } from '../save/preferences'
import { SaveService } from '../save/save-service'
import { entryOf } from '../save/save-record'
import type { SaveRecord, WorldEntry } from '../save/save-record'
import { SessionSave } from '../save/session-save'
import { UI } from '../ui/ui'
import type { State } from '../ui/ui'
import { Block, blocks, isCreativeMaterial, itemInfo } from '../world/blocks'
import { ChunkManager } from '../world/chunk-manager'
import { MAX, MIN, SIZE, chunkOf, columnKey } from '../world/grid'
import type { Vec3 } from '../world/grid'
import { World } from '../world/world'
import { REACH } from '../world/raycast'
import { Sound } from './audio'
import { craftRecipe, recipes } from './crafting'
import { FrameStats } from './fps'
import { Fires } from './fire'
import { FollowCamera } from './follow-camera'
import { InputManager } from './input'
import type { Control } from './input'
import { InteractionSystem } from './interaction'
import { bodyClear, bodyIntersects } from './player'
import { Pointer } from './pointer'
import { Session, startPose } from './session'
import type { Mode } from './session'

const STEP = 1 / 60
const MAX_STEPS = 5
const PREVIEW_SEED = 'Morgenbucht'
const PREVIEW_EYE: Vec3 = [-100, 53, 56]
const PREVIEW_TIME = 224
const STORAGE_MESSAGE = 'Der Browserspeicher ist nicht verfügbar. Neue Welten bleiben für diese Sitzung spielbar.'

interface Active {
  session: Session
  chunks: ChunkManager
  interaction: InteractionSystem
  save?: SessionSave
  online?: OnlineClient
}
interface Draft { record: SaveRecord; expected: number }

function id() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
}

export class App {
  private readonly renderer: Renderer
  private readonly ui: UI
  private readonly input: InputManager
  private readonly pointer: Pointer
  private readonly audio = new Sound()
  private readonly service = new SaveService()
  private readonly fps = new FrameStats()
  private readonly followCamera = new FollowCamera()
  private readonly prefs = readPreferences()
  private readonly drafts = new Map<string, Draft>()
  private active?: Active
  private connection?: OnlineClient
  private lastStrike = 0
  private avatarStrike = 0
  private avatarMotion: Motion = 'Idle'
  private onlineArrival?: string
  private preview?: ChunkManager
  private state: State = 'home'
  private control: Control = 'lock'
  private loading: 'new' | 'load' | 'return' | 'respawn' = 'new'
  private operation = 0
  private lastFrame = 0
  private dt = 0
  private hudTime = 0
  private fireRefresh = 0
  private animation = 0
  private contextLost = false
  private lastState: State = 'home'
  private changingWorld = false
  private recoveringPose = false

  constructor(canvas: HTMLCanvasElement, root: HTMLElement) {
    this.renderer = new Renderer(canvas)
    this.ui = new UI(root, this.renderer.icon, {
      create: (name, seed, mode) => this.create(name, seed, mode), load: id => void this.load(id),
      connect: profile => this.connect(profile),
      resume: control => this.resume(control), home: () => void this.home(), save: () => void this.active?.save?.flush(),
      return: () => this.returnToStart(), inventoryClose: () => this.pause(),
      choose: index => this.select(index, false),
      assign: (slot, id) => this.assign(slot, id), move: (from, to) => this.moveStack(from, to),
      craft: (index, amount) => this.craft(index, amount),
      setting: (key, value) => this.setting(key, value),
    })
    this.input = new InputManager(canvas, {
      look: (dx, dy) => this.active?.session.player.look(dx, dy, this.prefs.sensitivity / 100),
      select: (index, relative) => this.select(index, relative),
      inventory: () => this.openInventory(), fly: trigger => this.toggleFly(trigger === 'key'), pause: () => this.pause(),
      view: () => this.setting('view', this.prefs.view === 'first' ? 'third' : 'first'),
      blur: () => this.blur(), debug: () => this.setting('debug', !this.prefs.debug),
      releasedMine: () => this.active?.interaction.stopMining(),
    })
    this.pointer = new Pointer(canvas, () => this.play('lock'), () => {
      if (this.state === 'playing' && this.control === 'lock') this.pause()
    }, () => {
      this.control = 'drag'
      this.pause('Der Browser konnte die Maus nicht fangen. Im Ziehmodus kannst du direkt weiterspielen.')
    })
    this.control = this.pointer.supported ? 'lock' : 'drag'
    this.ui.preferences(this.prefs)
    void multiplayerAvailable().then(available => this.ui.lobby.available(available))
    this.audio.configure(this.prefs.volume, this.prefs.muted)
    window.addEventListener('resize', this.resize)
    window.visualViewport?.addEventListener('resize', this.resize)
    window.addEventListener('keydown', event => {
      if (event.code !== 'Escape' || this.state !== 'inventory') return
      event.preventDefault()
      this.pause()
    })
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
      else if (this.active) this.pause('Die Grafik wurde wiederhergestellt.')
      else this.openHome()
    })
    this.resize()
    this.openHome()
    requestAnimationFrame(this.frame)
  }

  private resize = () => {
    if (!this.contextLost) this.renderer.resize(this.prefs.quality, this.prefs.distance)
  }

  private stateTo(state: State) {
    this.state = state
    this.dt = 0
    this.ui.state(state)
    if (state === 'playing') return
    this.input.activate(null)
    this.avatarMotion = 'Idle'
    this.connection?.suspend()
    this.active?.interaction.reset()
    this.pointer.release()
    this.renderer.mark()
  }

  private openHome() {
    this.stateTo('home')
    if (!this.preview) {
      const world = new World('preview', PREVIEW_SEED)
      this.preview = new ChunkManager(world, this.renderer, error => this.fail(error))
    }
    void this.refreshWorlds()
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
    if (this.state !== 'home') return
    this.audio.activate()
    const fresh = id()
    this.begin(new Session(fresh, name || 'Meine Welt', seed || fresh.slice(0, 8), mode), 0, 'new')
  }

  private async load(id: string) {
    if (this.state !== 'home') return
    this.audio.activate()
    const operation = ++this.operation
    this.ui.loading('Welt wird geladen', 'Der Spielstand wird geprüft.')
    this.stateTo('loading')
    try {
      const draft = this.drafts.get(id)
      const record = draft?.record ?? await this.service.load(id)
      if (operation !== this.operation) return
      this.begin(new Session(id, record.name, record.seed, record.mode, record), draft?.expected ?? record.revision, 'load')
    } catch (error) {
      if (operation === this.operation) this.fail(error instanceof Error ? error.message : 'Die Welt konnte nicht geladen werden.')
    }
  }

  private connect(profile: Connect) {
    if (this.state !== 'home') return
    this.audio.activate()
    this.ui.loading('Raum wird geöffnet', 'Verbindung zum Mehrspieler-Server wird aufgebaut.')
    this.stateTo('loading')
    try {
      const connection = new OnlineClient(profile,
        message => this.receiveOnline(connection, message),
        detail => { if (this.connection === connection) this.fail(detail) })
      this.connection = connection
    } catch {
      this.fail('Die Verbindung zum Mehrspieler-Server konnte nicht geöffnet werden.')
    }
  }

  private receiveOnline(connection: OnlineClient, message: ServerMessage) {
    if (connection !== this.connection) return
    if (message.type === 'error') {
      this.fail(message.message)
      return
    }
    if (message.type === 'welcome') {
      const id = `online-${message.code}`
      const world = new World(id, message.seed, Uint32Array.from(message.deltas), message.generator, false)
      const fire = new Fires(world, message.fires)
      const session = new Session(id, 'Gemeinsame Insel', message.seed, message.mode, undefined, { world, fire })
      if (message.player) {
        session.inventory.slots = message.player.inventory
        Object.assign(session.offshore, message.player.offshore)
      }
      session.player.teleport(message.pose)
      session.time = message.time
      session.tutorial = 5
      this.lastStrike = 0
      this.begin(session, 0, 'load', connection)
      this.ui.room(message.code, 1, session.mode)
      this.ui.lobby.remember(message.code)
      return
    }
    const session = this.active?.session
    if (!session || this.active?.online !== connection) return
    if (message.type === 'state') {
      session.time = message.time
      this.ui.room(connection.code, message.peers.length, session.mode)
      this.renderer.setPeers(message.peers.filter(peer => peer.id !== connection.id))
      const strike = message.peers.find(peer => peer.id === connection.id)?.strike ?? 0
      if (strike > this.lastStrike) {
        this.avatarStrike++
        if (itemInfo(session.selectedId)?.tool) this.renderer.strikeTool(this.animation)
      }
      this.lastStrike = strike
    } else if (message.type === 'block') {
      const old = session.world.read(...message.cell)
      session.world.applyRemote(...message.cell, message.block)
      const [x, y, z] = session.player.eye
      const [bx, by, bz] = message.cell
      const placed = message.block !== Block.Air
      const color = blocks[placed ? message.block : old]?.color
      if (!message.falling && color && Math.hypot(x - bx, y - by, z - bz) < 9) {
        this.renderer.particles.burst(message.cell, [0, 1, 0], color, placed)
        this.audio.play(placed ? 'place' : 'mine')
      }
    } else if (message.type === 'water') {
      for (const change of message.changes) session.world.applyFlow(...change)
    } else if (message.type === 'fire') {
      session.fire.replace(message.fires)
      this.fireRefresh = 0
    } else if (message.type === 'player') {
      session.inventory.slots = message.player.inventory
      Object.assign(session.offshore, message.player.offshore)
      session.bench = message.bench
      if (this.state === 'inventory') this.ui.updateInventory(session)
      else this.updateHud()
    } else if (message.type === 'health') Object.assign(session.offshore, message.offshore)
    else if (message.type === 'bench') this.openInventory(message.cell)
    else if (message.type === 'mining') {
      const interaction = this.active.interaction
      interaction.progress = this.input.miningHeld && message.slot === session.selected &&
        message.target?.every((coordinate, axis) => coordinate === interaction.hit?.cell[axis]) ? message.progress : 0
    } else if (message.type === 'return') {
      session.player.teleport(message.pose)
      session.bench = null
      this.loading = 'load'
      this.onlineArrival = message.drowned ? 'Du bist im offenen Meer ertrunken. Dein Inventar ist bei dir.' : 'Du bist wieder am Startpunkt.'
      this.ui.loading('Zurück an Land', 'Der Startpunkt wird geladen.')
      this.stateTo('loading')
    } else if (message.type === 'notice' && (this.state === 'playing' || this.state === 'inventory')) this.ui.feedback(message.message)
  }

  private begin(session: Session, revision: number, loading: 'new' | 'load', online?: OnlineClient) {
    this.preview?.dispose()
    this.preview = undefined
    this.loading = loading
    this.followCamera.reset()
    this.avatarStrike = 0
    this.onlineArrival = undefined
    this.recoveringPose = false
    const chunks = new ChunkManager(session.world, this.renderer, error => this.fail(error))
    const interaction = new InteractionSystem(session, {
      notice: message => this.ui.feedback(message),
      changed: (cell, face, id, placed) => {
        this.avatarStrike++
        this.renderer.particles.burst(cell, face, blocks[id].color, placed)
        if (itemInfo(session.selectedId)?.tool) this.renderer.strikeTool(this.animation)
        this.audio.play(placed ? 'place' : 'mine')
        this.active?.save?.change()
        this.updateHud()
      },
      fireChanged: (cell, lit) => {
        this.avatarStrike++
        if (lit) {
          this.renderer.particles.burst(cell, [0, 1, 0], '#ffa64d', true)
          this.renderer.strikeTool(this.animation)
        }
        this.audio.play(lit ? 'fire' : 'place')
        this.fireRefresh = 0
        this.active?.save?.change()
        this.updateHud()
      },
      useBench: cell => this.openInventory(cell),
    })
    const save = online ? undefined : new SessionSave(session, this.service, revision, notice => {
      if (this.active?.session === session) this.ui.saving(notice.text, notice.failed)
    })
    this.active = { session, chunks, interaction, save, online }
    this.ui.room()
    this.ui.saving('')
    this.ui.loading('Landschaft entsteht', `Seed ${session.seed} · Die Umgebung wird aufgebaut.`)
    this.stateTo('loading')
  }

  private async home() {
    if (this.changingWorld) return
    this.changingWorld = true
    this.operation++
    this.connection?.close()
    this.connection = undefined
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
    this.renderer.setFireSources([])
    this.renderer.setPeers([])
    this.renderer.setLocalAvatar()
    this.ui.room()
    this.fireRefresh = 0
    this.changingWorld = false
    this.openHome()
    if (active?.save?.notice.failed) this.ui.feedback('Der Fortschritt bleibt in dieser Sitzung verfügbar.')
  }

  private fail(detail: string) {
    this.stateTo('error')
    this.ui.error(detail, !this.contextLost || Boolean(this.active))
  }

  private pause(detail = 'Fang die Maus oder wähle die Ziehsteuerung zum Weiterspielen.', title = 'Pause') {
    if (!this.active || this.contextLost) return
    this.active.session.bench = null
    this.ui.pause(this.active.session, title, detail, this.control, this.pointer.supported)
    this.stateTo('pause')
  }

  private blur() {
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
    if (!this.active || this.contextLost || (this.state !== 'pause' && this.state !== 'inventory')) return
    this.audio.activate()
    this.audio.play('ui')
    if (control === 'drag') {
      this.pointer.release()
      this.play(control)
    } else {
      this.pointer.request()
    }
  }

  private play(control: Control) {
    const active = this.active
    if (!active || this.contextLost) return
    active.session.bench = null
    active.online?.command({ type: 'resume' })
    this.control = control
    this.stateTo('playing')
    this.input.activate(control)
    this.updateHud()
  }

  private openInventory(bench: Vec3 | null = null) {
    if (this.state !== 'playing' || !this.active) return
    const { session, save } = this.active
    session.bench = bench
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

  private assign(slot: number, id: number) {
    if (this.state !== 'inventory' || !this.active) return
    const { session, save } = this.active
    if (session.assign(slot, id)) {
      if (isCreativeMaterial(id)) session.advance(4)
      save?.change()
      this.audio.play('ui')
    }
    this.ui.updateInventory(session)
  }

  private moveStack(from: number, to: number) {
    if (this.state !== 'inventory' || !this.active || this.active.session.mode !== 'collect') return
    const { session, save } = this.active
    if (this.active.online) {
      this.active.online.command({ type: 'move', from, to })
      return
    }
    if (session.inventory.move(from, to)) {
      save?.change()
      this.audio.play('ui')
    }
    this.ui.updateInventory(session)
  }

  private craft(index: number, amount: number) {
    if (this.state !== 'inventory' || !this.active || this.active.session.mode !== 'collect') return
    const { session, save } = this.active
    if (this.active.online) {
      this.active.online.command({ type: 'craft', recipe: index, amount })
      return
    }
    const recipe = recipes[index]
    const reason = craftRecipe(session.inventory, recipe, amount, session.hasBench)
    if (reason) {
      this.ui.feedback(reason)
      return
    }
    if (recipe.result.id === Block.Boards) session.advance(4)
    this.audio.play('ui')
    this.ui.feedback(`${recipe.result.count * amount} × ${itemInfo(recipe.result.id)!.name} hergestellt.`)
    save?.change()
    this.ui.updateInventory(session)
  }

  private toggleFly(showUnavailable: boolean): boolean {
    if (!this.active) return false
    const { session } = this.active
    if (session.mode !== 'free') {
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
    if (key === 'view') {
      this.followCamera.reset()
      if (this.state === 'playing') this.ui.feedback(this.prefs.view === 'third' ? 'Drittperson' : 'Ego-Ansicht')
    }
  }

  private returnToStart() {
    if (!this.active || this.state !== 'pause') return
    if (this.active.online) {
      this.active.online.command({ type: 'return' })
      return
    }
    this.loading = 'return'
    this.recoveringPose = false
    this.ui.loading('Zum Startpunkt', 'Ein trockener, freier Standort wird gesucht.')
    this.stateTo('loading')
  }

  private ready(active: Active, position: Vec3) {
    const { world } = active.session
    const x = chunkOf(position[0])
    const z = chunkOf(position[2])
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (x + dx < chunkOf(MIN) || x + dx > chunkOf(MAX) || z + dz < chunkOf(MIN) || z + dz > chunkOf(MAX)) continue
        const column = world.columns.get(columnKey(x + dx, z + dz))
        if (!column?.data || (!dx && !dz && column.meshed !== column.revision)) return false
      }
    }
    return true
  }

  private completeLoad(active: Active) {
    const { session, save } = active
    const { world, player } = session
    const drowned = this.loading === 'respawn'
    const returning = this.loading === 'return' || drowned
    const initial = returning ? startPose(world).position : player.pose.position
    active.chunks.update(initial, this.prefs.distance)
    if (!this.ready(active, initial)) return
    if (returning) {
      const pose = session.findReturn()
      if (!pose) {
        const message = 'Am Startpunkt wurde kein freier und trockener Standort gefunden.'
        if (this.recoveringPose || drowned) this.fail(message)
        else this.pause(message)
        return
      }
      player.teleport(pose)
      save?.change()
      if (drowned) {
        session.offshore.reset()
        void save?.flush()
        this.pause('Du bist im offenen Meer ertrunken. Dein Inventar ist bei dir.', 'Zurück am Startpunkt')
      } else this.pause('Du bist wieder am Startpunkt.')
      return
    }
    if (!bodyClear(player.pose.position, world.read)) {
      this.returnToStartFromLoad()
      return
    }
    if (this.loading === 'new') void save?.flush()
    else if (this.drafts.has(session.id)) save?.change()
    else if (save) this.ui.saving('Gespeichert')
    const arrival = this.onlineArrival
    this.onlineArrival = undefined
    this.pause(arrival ?? 'Wähle deine Maussteuerung und erkunde die Landschaft.', arrival ? 'Zurück am Startpunkt' : 'Bereit zum Erkunden')
  }

  private returnToStartFromLoad() {
    this.loading = 'return'
    this.recoveringPose = true
    this.ui.loading('Startpunkt wird gesucht', 'Der gespeicherte Standort ist versperrt.')
  }

  private updateHud() {
    if (this.state !== 'playing' || !this.active) return
    const { session, interaction } = this.active
    this.ui.hud(session, interaction, this.control, this.prefs.tutorial)
  }

  private frame = (now: number) => {
    requestAnimationFrame(this.frame)
    const elapsed = this.lastFrame ? Math.min(.1, (now - this.lastFrame) / 1000) : 0
    this.lastFrame = now
    if (document.hidden || this.contextLost) return
    try {
      this.draw(now, elapsed)
    } catch (error) {
      if (this.state !== 'error') {
        console.error(error)
        this.fail('Das Spiel wurde durch einen unerwarteten Fehler unterbrochen.')
      }
    }
  }

  private draw(now: number, elapsed: number) {
    const freshStats = this.fps.frame(now)
    this.animation += elapsed
    const active = this.active
    if (!active) {
      this.preview?.update(PREVIEW_EYE, this.prefs.distance + 1)
      this.renderer.render(PREVIEW_EYE, .64 + Math.sin(this.animation * .12) * .055, -.28, PREVIEW_TIME, this.animation, false)
      return
    }
    const { session, interaction, chunks, save, online } = active
    const { player } = session
    if (this.state === 'loading' && !this.changingWorld) this.completeLoad(active)
    if (this.state === 'playing' || this.state === 'pause' || this.state === 'inventory') {
      chunks.update(player.pose.position, this.prefs.distance)
    }
    if (this.state === 'playing') this.simulate(active, elapsed)
    if (this.state === 'playing' || this.state === 'pause' || this.state === 'inventory') save?.tick(now)
    if (this.state === 'playing') {
      const hit = interaction.hit
      const canPlace = itemInfo(session.selectedId)?.block !== undefined
      this.renderer.mark(hit?.cell, canPlace ? hit?.adjacent : undefined, !interaction.placement)
      if (now >= this.hudTime) {
        this.hudTime = now + 85
        this.updateHud()
      }
    }
    const eye = player.eye
    const direction = player.direction
    const third = this.prefs.view === 'third' ?
      this.followCamera.position(eye, direction, player.pose.yaw, session.world.read, elapsed) : null
    const camera = third ?? eye
    const submerged = session.world.submerged(...camera)
    this.renderer.setLocalAvatar(third ? {
      avatar: online?.avatar ?? AVATARS[0].id, pose: player.pose, motion: this.avatarMotion, strike: this.avatarStrike,
    } : undefined)
    if (now >= this.fireRefresh) {
      this.renderer.setFireSources(session.fire.sources(eye, this.prefs.distance * SIZE))
      this.fireRefresh = now + 120
    }
    this.renderer.render(camera, player.pose.yaw, player.pose.pitch, session.time, this.animation, submerged, elapsed)
    if (third && this.state === 'playing') {
      const distance = interaction.hit?.distance ?? REACH
      const point: Vec3 = [eye[0] + direction[0] * distance, eye[1] + direction[1] * distance, eye[2] + direction[2] * distance]
      this.ui.aimAt(this.renderer.project(point))
    } else {
      this.ui.aimAt()
      if (this.state === 'playing') this.renderer.renderTool(session.selectedId, this.animation, interaction.progress > 0)
    }
    if (freshStats && this.prefs.debug) {
      const stats = this.renderer.stats
      const position = player.pose.position.map(value => value.toFixed(1)).join(' / ')
      this.ui.debug(`${this.fps.fps} FPS · ${stats.width} × ${stats.height}\n${chunks.loaded} Chunkspalten · ${chunks.pending} ausstehend\n${stats.triangles} Dreiecke · ${stats.calls} Draw Calls\n${stats.geometries} GPU-Geometrien · X / Y / Z ${position}`)
    }
  }

  private simulate(active: Active, elapsed: number) {
    const { session, interaction, save, online } = active
    this.dt = Math.min(this.dt + elapsed, STEP * MAX_STEPS)
    for (let index = 0; index < MAX_STEPS && this.dt >= STEP && this.state === 'playing'; index++) {
      this.dt -= STEP
      const movement = this.input.movement()
      const { player } = session
      if (!online) {
        if (session.world.gravity.advance(STEP, cell => bodyIntersects(player.pose.position, cell),
          (from, to) => { session.fire.relocate(from, to) })) save?.change()
        if (session.world.water.advance(STEP)) save?.change()
        if (session.fire.advance(STEP)) save?.change()
      }
      const moved = player.step(movement, STEP)
      this.avatarMotion = player.flying ? 'Fly' : player.swimming ? 'Swim' : !player.grounded ? 'Jump'
        : moved > .005 ? movement.fast ? 'Run' : 'Walk' : 'Idle'
      if (session.moved(moved)) save?.change()
      if (!online && session.stepOffshore(STEP)) save?.change()
      if (!online && session.mode === 'collect' && session.offshore.health === 0) {
        this.loading = 'respawn'
        this.ui.loading('Zurück an Land', 'Der Startpunkt wird geladen.')
        this.stateTo('loading')
        break
      }
      if (!online) session.time = (session.time + STEP) % DAY_LENGTH
      this.renderer.particles.update(STEP)
      const actions = this.input.actions()
      if (online) {
        const previous = interaction.hit?.cell
        interaction.aim()
        if (previous?.some((coordinate, axis) => coordinate !== interaction.hit?.cell[axis])) interaction.stopMining()
        online.step(STEP, { ...actions, held: session.mode === 'collect' ? actions.held : undefined,
          slot: session.selected, pose: player.pose, item: session.selectedId, motion: this.avatarMotion, target: interaction.hit?.cell ?? null })
      } else interaction.step(actions, STEP)
    }
  }
}
