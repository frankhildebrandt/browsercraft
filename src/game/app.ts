import { cablewayEntrance, cablewayHint } from './cableway-travel'
import { cablewayFrame, cablewaySeat, isCablewayRide } from '../world/cableway/service'
import { transitObstacle } from './transit-obstacle'
import { nearMetroDoor } from './metro-collisions'
import { turnWithWagon } from './metro-view'
import { atMetroAccess } from '../world/metro/network'
import { metroSeat, metroTimetable } from '../world/metro/timetable'
import { metroExitHint, metroWaitingHint } from '../ui/metro-wayfinding'
import type { ActiveIsland, IslandStart } from './active-island'
import { islandMoment } from './active-island'
import { IslandView } from '../render/island-view'
import { HomeShowcase } from './home-showcase'
import { islandFocus } from './voyage-camera'
import { voyageEnvironment } from './voyage-environment'
import { BlockEffects } from '../render/block-effects'
import { BlastEffects } from '../render/blast-effects'
import { Block } from '../world/block-ids'
import { Renderer } from '../render/renderer'
import { OnlineClient, flights, islands, multiplayerAccount, multiplayerProtocol } from '../multiplayer/client'
import type { OnlineStatus } from '../multiplayer/client'
import type { Avatar } from '../characters/appearance'
import { avatarName } from '../characters/appearance'
import { readAvatar, writeAvatar } from '../save/character-preference'
import type { Connect, NpcTrade, Peer, QuestTracker, ServerMessage, TntExplode, Welcome } from '../multiplayer/protocol'
import { readPreferences, writePreferences } from '../save/preferences'
import type { Preferences } from '../save/preferences'
import { ClientUpdates } from '../update/release'
import { storeResume, takeResume } from '../update/resume'
import type { OnlineResume } from '../update/resume'
import { CLIENT_VERSION } from '../update/version'
import { UI } from '../ui/ui'
import type { CharacterTarget, State } from '../ui/ui'
import { biomeName } from '../world/biomes'
import { ChunkManager } from '../world/chunk-manager'
import type { ChartPoint, Destination, TravelDestination } from '../world/sea-chart'
import type { IslandAdminCommand } from '../world/island-admin'
import { SIZE, chunkOf, columnKey, sameCell } from '../world/grid'
import type { Vec3 } from '../world/grid'
import { World } from '../world/world'
import { IslandClock } from './island-clock'
import type { IslandMoment } from './island-clock'
import { blendWeather, orbitalWeather, type WeatherFrame } from '../world/weather'
import { DAY_LENGTH } from '../world/night-sky'
import { Sound } from './audio'
import { InventoryCommands } from './inventory-commands'
import { FrameStats, measureRefreshRate, nextFrame } from 'slop3.js/render/pacing'
import { isGraphicsSetting, photoGraphics } from '../render/graphics-quality'
import { applyPreset, graphicsPresets } from '../render/graphics-presets'
import { chooseStage, gpuTier, targetFrameTime } from '../render/optimal-graphics'
import { savePhoto } from '../ui/save-photo'
import { GameDiagnostics } from './diagnostics'
import { GraphicsEngine } from './graphics-engine'
import { Fires } from './fire'
import { InputManager } from './input'
import { InteractionSystem } from './interaction'
import { returnMessage } from './offshore'
import type { FlightAir } from './glider'
import { bodyClear, type Movement, type Pose } from './player'
import { offersRest } from './rest'
import { PlayState } from './play-state'
import { Pointer } from './pointer'
import { Session } from './session'
import { Voyage } from './voyage'
import { RocketFlight } from './rocket-flight'
import { LinerPassage } from './liner-passage'
import { WHISTLE_BLAST } from '../blocks/families/ship-whistle'
import { linerModel } from '../world/liner-model'
import { LINER_ID, linerAtHelm, linerMooring } from '../world/liner-port'
import { readAchievements, type AchievementView, type Unlock } from './achievements/journal'
import { itemInfo } from '../items/catalog'
import { BlockDiscoveryNotice } from '../ui/block-discovery'
import { MealControl } from './food/meal-control'
import { NpcRoster } from './npcs/npc-roster'
import { atStall, tradeVisit } from './trade/trade-visit'
import type { TradeVisit } from './trade/trade-visit'
import type { TradeDeal } from './trade/trade-deal'
import { formatTaler } from './wallet/taler-format'
import { aimNpc } from './npcs/npc-aim'
import { DialogueFlow } from './dialogue/dialogue-flow'
import { PlayerQuests } from './quests/player-quests'
import { questGains } from './quests/quest-gains'
import { questPrey } from './quests/quest-prey'
import type { QuestView } from './quests/quest-types'
import { shakeFor } from './camera-shake'
import { CombatControl } from './combat/combat-control'
import type { CombatStand } from './combat/combat-control'

type Journey = Voyage | LinerPassage | RocketFlight

/** Chunk radius that must be meshed before the loading screen compiles the scene's shaders for every pass. */
const SHADER_WARMUP_RADIUS = 3
const LEGACY_INVENTORY = 'Dein früheres Inselinventar wartet hier. Mach Platz und tritt der Insel erneut bei, um es zu übernehmen.'
const UPDATE_ATTEMPT = 'wuerfelwild.client-update-attempt'
/** Blocks a heavy blow shakes the camera. */
const FIGHT_SHAKE = .07

function id() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
}

export class App {
  private onlineJournal?: AchievementView
  private readonly discoveries = new BlockDiscoveryNotice(message => {
    if (this.state === 'playing') this.ui.feedback(message)
  }, kind => itemInfo(kind)?.name ?? 'Block')
  private readonly view: IslandView
  private readonly blockEffects: BlockEffects
  private readonly blastEffects: BlastEffects
  private readonly engine: GraphicsEngine
  private readonly ui: UI
  private readonly updates: ClientUpdates
  private readonly input: InputManager
  private readonly pointer: Pointer
  private readonly playState: PlayState
  private readonly audio = new Sound()
  private readonly meal = new MealControl({
    munch: swallow => this.audio.munch(swallow),
    notice: message => { if (this.state === 'playing') this.ui.feedback(message) },
  })
  private readonly fps = new FrameStats()
  private readonly diagnostics = new GameDiagnostics(() => {
    const { triangles, calls, geometries, textures, programs, shadows, reflection, overviewWork, renderTimes, startupStage, surveyMs,
      shaderWarmupMs } = this.renderer.stats
    const chunks = this.active?.chunks
    const pass = shadows ? ', Schattenkarte erneuert' : reflection ? ', Reflexion erneuert' : ''
    const { lodQuality, distance } = this.prefs
    const overview = overviewWork ? `, Fernansicht: ${overviewWork}` : ''
    const stages = [
      [`GPU vorbereiten (${startupStage ?? 'Start'})`, renderTimes.startup],
      ['Fernansicht übernehmen', renderTimes.overview], ['Szene', renderTimes.scene], ['LOD-Sichtbarkeit', renderTimes.lod], ['LOD-Nähte', renderTimes.seams],
      ['Licht', renderTimes.lights], ['Effekte', renderTimes.effects], ['Spiegelung', renderTimes.reflection],
      ['Zeichenaufruf', renderTimes.draw], ['Kantenglättung', renderTimes.antialiasing],
    ].flatMap(([name, ms]) => Number(ms) >= 1 ? [`${name} ${Math.round(Number(ms))} ms`] : [])
    const terrain = chunks ? ` · Chunks ${chunks.loaded} geladen / ${chunks.pending} offen · Mesh-Transfer ${(chunks.meshInputBytes / 1048576).toFixed(1)} MiB gesamt` : ''
    const survey = surveyMs >= 1 ? ` · Inselplan im Worker ${Math.round(surveyMs)} ms` : ''
    const warmup = shaderWarmupMs >= 1 ? ` · Shader vorbereitet in ${Math.round(shaderWarmupMs)} ms` : ''
    const network = this.connection ? ` | Server ${this.connection.networkDiagnostics}` : ''
    const { context, cached, decoded, pending, voices } = this.audio.diagnostics
    const sound = `Audio ${context} · ${cached} Dateien, ${decoded} Clips, ${pending} in der Dekodierwarteschlange, ${voices} Stimmen`
    return `${triangles} Dreiecke, ${calls} Draw Calls, ${geometries} GPU-Geometrien, ${textures} Texturen, ${programs} Shaderprogramme${pass}${overview}${terrain}${survey}${warmup} · LOD ${lodQuality}, Detail ${distance}${network} | ${sound}${stages.length ? ` | ${stages.join(', ')}` : ''}`
  })
  private readonly chunkTiming = (ms: number) => this.diagnostics.task('Chunk-Antwort', ms)
  private readonly markPreviewChunks = () => this.diagnostics.mark('Chunks')
  private readonly prefs = readPreferences()
  private avatar = readAvatar()
  private applyingCharacter = false
  private active?: ActiveIsland
  private peers: readonly Peer[] = []
  private readonly npcs = new NpcRoster()
  /** The trader's stall the inventory screen shows, if any. */
  private visit?: TradeVisit
  private readonly quests = new PlayerQuests()
  private trackedQuests: readonly QuestView[] = []
  /** The mobs in view, the fights with them and the keys that steer them. */
  private readonly combat: CombatControl
  /** The class sheet was opened from the running game and returns to it. */
  private classesFromPlay = false
  private readonly dialogue = new DialogueFlow({
    screen: () => this.state === 'dialogue' || this.state === 'playing' ? this.state : 'other',
    open: () => this.playState.moveTo('dialogue'),
    close: () => this.closeDialogue(),
    send: command => this.active?.online.command(command),
    show: (page, speaker) => this.ui.dialogue.show(page, speaker, this.reducedMotion.matches),
    notice: text => this.ui.feedback(text),
    figure: npc => this.npcs.figures.find(figure => figure.id === npc),
  })
  private connection?: OnlineClient
  private checkingServer = false
  private continuation?: OnlineResume
  private applyingUpdate = false
  private updateTimer?: number
  private blockedUpdate?: string
  private islandList?: AbortController
  private voyage?: Journey
  private lastStrike = 0
  /** The character fell while it was being played and goes on without a stop once the start point is there. */
  private revived = false
  private arrivalNotice?: { title: string; detail: string }
  private preview?: HomeShowcase
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  private lastFrame = 0
  private hudTime = 0
  private animation = 0
  private contextLost = false
  private optimizing = false
  private lastState: State = 'home'
  private recoveringPose = false

  static async start(canvas: HTMLCanvasElement, root: HTMLElement, onFirstPaint?: () => void) {
    return new App(await Renderer.forGame(canvas, CLIENT_VERSION), root, onFirstPaint)
  }

  private constructor(private readonly renderer: Renderer, root: HTMLElement, private onFirstPaint?: () => void) {
    const { canvas } = renderer
    // Preview of the painted Wegmensch figures until they replace the modular ones: ?heldenfiguren
    this.renderer.useHeroFigures(new URLSearchParams(location.search).has('heldenfiguren'))
    this.blockEffects = new BlockEffects(this.renderer, this.audio)
    this.renderer.setLodQuality(this.prefs.lodQuality)
    this.ui = new UI(root, this.renderer.icon, {
      connect: profile => this.connect(profile),
      retryConnection: () => void this.checkServer(),
      characterOpen: target => this.openCharacter(target),
      characterClose: () => this.closeCharacter(),
      characterApply: avatar => this.applyCharacter(avatar),
      achievementsOpen: () => this.openAchievements(),
      achievementsClose: () => this.closeAchievements(),
      achievementChime: tier => this.audio.achievement(tier),
      classesOpen: () => this.openClasses(), classesClose: () => this.closeClasses(), classChoose: id => this.combat.choose(id),
      resume: control => this.playState.resume(control), fullscreen: () => this.resumeFullscreen(), releaseMouse: () => this.playState.pause(),
      adminOpen: () => this.openAdmin(), adminClose: () => this.closeAdmin(), administer: command => this.administer(command),
      home: () => this.home(),
      return: () => this.returnToStart(), inventoryClose: () => this.playState.pause(),
      dialogueChoose: entry => this.dialogue.choose(entry),
      harborClose: () => this.closeHarbor(), sail: (island, origin) => this.startVoyage(island, origin),
      islandMapOpen: () => this.playState.openMap(), islandMapClose: () => this.playState.closeMap(),
      skipVoyage: () => this.skipVoyage(),
      applyUpdate: () => void this.applyUpdate(),
      choose: index => this.select(index, false),
      assign: (slot, id) => this.inventory?.assign(slot, id), move: (from, to) => this.inventory?.move(from, to),
      craft: (index, amount) => this.inventory?.craft(index, amount), sort: () => this.inventory?.sort(),
      chest: command => this.inventory?.chest(command),
      lightFurnace: () => this.inventory?.lightFurnace(),
      trade: (side, item, count) => this.visit && this.inventory?.trade(this.visit.npc, side, item, count),
      diagnostics: () => this.diagnosticText(),
      setting: (key, value) => this.setting(key, value),
      graphicsPreset: index => this.applyGraphics(applyPreset(this.prefs, index)),
      graphicsOptimal: () => void this.optimizeGraphics(),
      renderSize: settings => this.renderer.renderSize(settings),
    }, this.avatar)
    const detail = renderer.blockSurfaceDetail
    detail.onChange = () => this.ui.textureStatus(this.prefs.textureQuality, detail)
    this.engine = new GraphicsEngine(this.renderer, this.prefs, this.ui, this.diagnostics)
    this.view = new IslandView(this.renderer, this.ui.hud, this.audio, this.prefs, () => this.avatar)
    this.blastEffects = new BlastEffects(this.renderer, this.audio, amount => this.view.shake(amount))
    this.renderer.onTremble = (at, strength) => {
      const [x, y, z] = this.active?.session.player.pose.position ?? at
      this.view.shake(shakeFor(Math.hypot(at[0] - x, at[1] - y, at[2] - z)) * strength * .3)
    }
    this.ui.combat.onAbility = slot => this.clickAbility(slot)
    this.combat = new CombatControl({
      scene: this.renderer.fights, display: this.ui.combat,
      send: command => Boolean(this.active?.online.command(command)),
      self: () => this.connection?.id ?? '',
      survival: () => Boolean(this.active && !this.active.session.creative),
      locate: player => this.chestOf(player),
      inView: place => this.renderer.onScreen(place)?.every(share => share > 0 && share < 100) ?? false,
      name: player => this.peers.find(({ id }) => id === player)?.name,
      notice: text => { if (this.state === 'playing' || this.state === 'classes') this.ui.feedback(text) },
      sound: (kind, at, critical) => {
        const listener = this.active?.session.player.pose
        if (listener && this.state === 'playing') this.audio.combat(kind, at && { cell: at, listener }, critical)
      },
      swing: () => { if (this.state === 'playing') this.view.swing(this.animation) },
      push: velocity => this.active?.session.player.push(velocity),
      rush: (to, reach) => this.active?.session.player.rush(to, reach),
      jolt: strength => this.view.shake(strength * FIGHT_SHAKE),
      slain: (name, level) => this.ui.defeat.blame(`${name} · Stufe ${level}`),
      fanfare: () => this.audio.achievement(1),
    })
    this.updates = new ClientUpdates(CLIENT_VERSION, release => {
      this.ui.release(Boolean(release), this.applyingUpdate)
      this.queueUpdate()
    })
    this.input = new InputManager(canvas, {
      look: (dx, dy) => this.active?.session.player.look(dx, dy, this.prefs.sensitivity / 100),
      select: (index, relative) => this.pressSlot(index, relative),
      target: () => { if (this.active && this.state === 'playing') this.combat.cycle(combatStand(this.active.session)) },
      combatBar: () => { if (this.state === 'playing') this.combat.toggleBar() },
      classes: () => this.openClasses(),
      inventory: () => this.openInventory(), harbor: () => void this.openHarbor(), metro: () => this.useTransit(),
      fly: () => this.toggleFly(), glide: () => this.toggleGlider(),
      torch: () => this.toggleTorch(),
      creative: () => this.toggleCreative(),
      view: () => this.setting('view', this.prefs.view === 'first' ? 'third' : 'first'),
      blur: () => this.blur(), debug: () => this.setting('debug', !this.prefs.debug), photo: () => void this.takePhoto(),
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
    }, () => this.ui.feedback('Die Tastensperre für Esc und F6 wurde abgelehnt.'), this.onMenuKey)
    this.playState = new PlayState(this.pointer.supported ? 'lock' : 'drag', {
      pointer: this.pointer,
      availability: () => ({ hasIsland: Boolean(this.active?.online.connected), contextLost: this.contextLost,
        updating: this.applyingUpdate, voyaging: Boolean(this.voyage) }),
      screenChanged: state => this.changeScreen(state),
      showPause: (detail, title, held) => this.showPause(detail, title, held),
      showMap: () => {
        if (!this.active) return
        this.ui.islandMap.show(this.active.session, this.active.metro)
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
        active.online.command({ type: 'resume' })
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
    void this.checkServer()
    this.audio.configure(this.prefs)
    window.addEventListener('resize', this.resize)
    window.addEventListener('online', () => {
      this.connection?.reconnect()
      if (this.state === 'home') void this.checkServer()
      void this.updates.check()
      this.queueUpdate()
    })
    window.visualViewport?.addEventListener('resize', this.resize)
    document.addEventListener('visibilitychange', () => {
      this.lastFrame = 0
      this.fps.reset()
      this.diagnostics.breakFrameSequence()
      this.audio.preload()
      this.syncSoundtrack(this.state)
      if (document.hidden) this.audio.weather()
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
    void this.engine.select(this.prefs.engine)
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

  private pendingSoundtrack?: 'arrival' | 'return'
  private soundtrackPhase?: string
  private soundtrackWeather?: string

  private get state() { return this.playState.screen }
  private get control() { return this.playState.control }

  private syncSoundtrack(state: State) {
    this.audio.setSoundtrackPlaying(!document.hidden && (state === 'playing' || state === 'dialogue'))
  }

  private changeScreen(state: State) {
    if (state !== 'character-editor') {
      this.applyingCharacter = false
    }
    if (state !== 'harbor') {
      this.islandList?.abort()
      this.islandList = undefined
    }
    if (state !== 'inventory') this.visit = undefined
    if (state !== 'dialogue') {
      this.dialogue.end()
      this.ui.dialogue.stop()
    }
    if (state !== 'inventory' && this.active?.session.chest) {
      this.active.online.command({ type: 'chest-close' })
      this.active.session.closeChest()
    }
    if (state !== 'home') this.revealStartup()
    if (state !== 'loading') this.ui.defeat.lift()
    this.ui.state(state)
    this.syncSoundtrack(state)
    if (state === 'playing') {
      const session = this.active?.session
      if (session) void this.ui.minimap.load(session.world)
      if (session && this.pendingSoundtrack) {
        this.audio.soundtrack(session.world.terrain.biome, this.pendingSoundtrack)
        this.pendingSoundtrack = undefined
      }
      return
    }
    if (state === 'home') this.audio.stopSoundtrack()
    if (state !== 'sailing' && state !== 'dialogue') this.audio.weather()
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
        this.diagnostics.error('Startvorschau', error)
        this.revealStartup()
      }, this.chunkTiming)
    }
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
    if (resume) {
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
    if (this.contextLost || this.voyage || this.state === 'loading' || this.state === 'sailing' || this.state === 'admin' || this.state === 'character-editor' ||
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
      if (await multiplayerProtocol() !== release.protocol) {
        if (!automatic) this.ui.feedback('Der Spielserver ist für diesen Client-Build noch nicht erreichbar.')
        return
      }
      if (this.active !== active || this.updates.available !== release || !this.canApplyUpdate(automatic)) return
      if (online && !online.canReload) throw new Error('Das Update wartet, bis dein Charakterschlüssel gespeichert werden kann.')

      this.ui.loading('Browsercraft wird aktualisiert', 'Der Spielstand wird für den neuen Client vorbereitet.')
      this.playState.moveTo('loading')
      frozen = true
      if (active) {
        const { player, bar, mode, savedSelection: selected } = active.session
        const { code, name, avatar, account, islandRevision } = active.online.resumeAt(active.online.code, player.pose)
        storeResume({ type: 'online', code, name, avatar, account, islandRevision, pose: player.pose, bar, selected, flying: mode === 'free' && player.flying })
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

  private async checkServer() {
    if (this.state !== 'home' || this.checkingServer) return
    this.checkingServer = true
    this.ui.lobby.checking()
    try {
      const [protocol, account] = await Promise.all([multiplayerProtocol(), multiplayerAccount()])
      const join = this.ui.lobby.available(protocol, account)
      if (join) this.connect(join, true)
    } finally {
      this.checkingServer = false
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
    if (this.state === 'playing' || this.state === 'inventory' || this.state === 'island-map' || this.state === 'harbor') {
      this.playState.moveTo('pause')
      this.showPause('Die Verbindung zum Spielserver wird wiederhergestellt.', 'Pause', false)
    }
    if (this.active?.session.temporaryCreative) {
      this.setTemporaryCreative(this.active, false)
      if (this.state === 'admin') this.ui.admin.status('Creative wurde beim Verbindungsabbruch beendet.')
    }
    this.updatePeers([])
    this.clearNpcs()
    if (this.voyage && !this.voyage.accepted) this.voyage.failure = 'Die Verbindung wurde während der Reise unterbrochen.'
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
      const sameIsland = active?.online === connection && active.session.id === id
      const islandRevision = message.islandRevision ?? 0
      const reset = message.reset || (sameIsland && islandRevision !== active.islandRevision)
      if (sameIsland && !reset && active.session.seed === message.seed &&
        active.session.world.terrain.version === message.generator && active.session.mode === message.mode &&
        active.session.world.terrain.biomeOverride === message.biome &&
        (message.width === undefined || active.session.world.width === message.width) &&
        (message.depth === undefined || active.session.world.depth === message.depth) &&
        (message.shape === undefined || active.session.world.terrain.shape === message.shape)) {
        this.adoptJournal(message.achievements)
        this.ui.taler.show(message.taler)
        this.showQuests(message.quests ?? [], message.questOffers ?? [])
        this.refreshOnline(active, message)
        this.showCharges(message, active.session)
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
      this.adoptJournal(message.achievements)
      this.ui.taler.show(message.taler)
      this.showQuests(message.quests ?? [], message.questOffers ?? [])
      this.begin(session, { online: connection, clock, legacyPending: message.legacyPending, islandRevision, metro: message.metro })
      this.showCharges(message, session)
      if (message.recovered) this.arrivalNotice = world.terrain.moon ?
        { title: 'An der Raumstation', detail: 'Der Mond wurde wegen eines beschädigten Spielstands neu erzeugt.' } :
        { title: 'Am Bootssteg', detail: 'Die Insel wurde wegen eines beschädigten Spielstands neu erzeugt.' }
      else if (reset) this.arrivalNotice = { title: 'Am Bootssteg', detail: 'Die Insel wurde neu erzeugt.' }
      this.ui.room(1, session.mode)
      return
    }
    if (message.type === 'sail-refused') {
      if (this.voyage) this.voyage.failure = message.message
      return
    }
    const active = this.active
    if (active?.online !== connection) return
    const { session } = active
    if (message.type === 'achievements') {
      this.onlineJournal = message.view
      this.achievementUpdate(message.view, message.unlocks)
    } else if (message.type === 'wallet') {
      this.ui.taler.change(message.taler, message.change)
      if (message.change > 0) this.audio.coin()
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
    } else if (message.type === 'rest') this.settle(active, message)
    else if (message.type === 'teleport' || message.type === 'metro-move' || message.type === 'cableway-move') {
      active.ride = message.type === 'teleport' ? undefined : message.ride
      active.rest = session.player.rest = undefined
      active.wagonView = undefined
      this.view.resetCamera()
      session.player.teleport(message.pose)
      this.audio.resetMovement()
      session.station = null
      session.closeChest()
      active.interaction.reset()
      this.input.releaseActions()
      this.renderer.mark()
      if (this.state === 'inventory') this.ui.updateInventory(session)
      if (this.state === 'island-map') this.ui.islandMap.show(session, active.metro)
      this.updateHud()
      this.ui.feedback(message.type === 'teleport' ? 'Teleportiert.' : message.label)
    } else if (message.type === 'state') {
      this.syncClock(active, message)
      this.renderer.unicorns.snapshots.receive(message.weatherTime, message.unicorns)
      this.ui.room(message.peers.length, session.mode)
      if (!this.voyage) this.updatePeers(message.peers.filter(peer => peer.id !== connection.id))
      const strike = message.peers.find(peer => peer.id === connection.id)?.strike ?? 0
      if (strike > this.lastStrike && this.state === 'playing') this.view.swing(this.animation)
      this.lastStrike = strike
    } else if (message.type === 'block') {
      const old = session.world.read(...message.cell)
      session.world.applyRemote(...message.cell, message.block)
      this.blockEffects.remote(session, message, old, active.interaction.hit, this.state === 'playing')
    } else if (message.type === 'tnt-primed') {
      session.world.applyRemote(...message.cell, Block.Air)
      this.blastEffects.primed(message, session.player.pose, this.state === 'playing')
    } else if (message.type === 'tnt-explode') {
      this.receiveBlast(session, message)
    } else if (message.type === 'water') {
      for (const change of message.changes) session.world.applyFlow(...change)
    } else if (message.type === 'fire') {
      session.fire.replace(message.fires)
      if (message.ignition && this.state === 'playing') this.audio.play('fire', undefined,
        { cell: message.ignition, listener: session.player.pose })
      this.view.invalidateLights()
    } else if (message.type === 'player') {
      const hunger = session.character.satiation.value
      session.character.restore(message.player)
      this.meal.observe(hunger, session.character.satiation.value)
      if ((message.cue === 'craft' && this.state === 'inventory') || (message.cue === 'pickup' && this.state === 'playing')) {
        this.audio.play(message.cue)
      } else if (message.cue === 'eat' && this.state === 'playing') this.meal.eaten()
      session.station = message.station
      session.furnaceHeat = message.heat ?? 0
      if (this.state === 'inventory') this.ui.updateInventory(session)
      else this.updateHud()
    } else if (message.type === 'health') {
      const hunger = session.character.satiation.value
      session.offshore.restore(message.offshore)
      session.character.satiation.restore(message.satiation)
      this.meal.observe(hunger, message.satiation)
    }
    else if (message.type === 'station') this.openInventory(message.cell, null, message.heat)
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
      active.ride = active.rest = session.player.rest = undefined
      session.player.teleport(message.pose)
      session.station = null
      this.pendingSoundtrack = 'return'
      this.arrivalNotice = { title: 'Zurück am Startpunkt', detail: returnMessage(message.cause) }
      this.revived = this.state === 'playing' && message.cause !== undefined
      if (message.cause && this.revived) {
        this.ui.defeat.fall(message.cause)
        this.audio.combat('defeat')
      }
      this.ui.loading('Zurück an Land', 'Der Startpunkt wird geladen.')
      this.playState.moveTo('loading', this.revived)
    } else if (message.type === 'notice' && (this.state === 'playing' || this.state === 'inventory' || this.state === 'classes')) {
      this.ui.feedback(message.message)
    } else if (message.type === 'mobs') this.combat.mobs(message)
    else if (message.type === 'allies') this.combat.allies(message.allies)
    else if (message.type === 'combat') {
      this.combat.state(message, performance.now() / 1000)
      session.player.pace = this.combat.pace
      if (this.state === 'classes') this.showClasses(active)
    } else if (message.type === 'combat-events') this.combat.events(message.events, performance.now() / 1000)
    else if (message.type === 'npcs') {
      this.npcs.apply(message)
      this.renderer.setNpcs(this.npcs.figures)
      this.keepStall(session)
    } else if (message.type === 'npc-dialogue' || message.type === 'npc-quest') {
      if (message.type === 'npc-quest' && this.quests.rewarded(message.quest)) {
        this.audio.achievement(1)
        this.ui.combat.finished(message.quest)
      }
      this.dialogue.receive(message)
    }
    else if (message.type === 'quests') this.questNews(message)
    else if (message.type === 'npc-trade') this.receiveTrade(session, message)
  }

  /** Show the charges already burning on an island the player just reached. */
  private showCharges({ primed = [] }: Welcome, session: Session) {
    this.blastEffects.clear()
    for (const fuse of primed) this.blastEffects.primed(fuse, session.player.pose, false)
  }

  /** Clear the cells a blast broke, throw the player with its push and show and sound it. */
  private receiveBlast(session: Session, message: TntExplode) {
    for (const [x, y, z] of message.removed) session.world.applyRemote(x, y, z, Block.Air)
    if (message.impulse) session.player.push(message.impulse)
    this.blastEffects.exploded(message, session.player.pose, this.state === 'playing')
  }

  /** Open a trader's stall when the server asks, or show its newer lists and the outcome of a trade. */
  private receiveTrade(session: Session, message: NpcTrade) {
    const trader = this.npcs.figures.find(figure => figure.id === message.npc)
    if (message.open && trader && (this.state === 'playing' || this.state === 'dialogue')) {
      this.visit = tradeVisit(trader, message)
      this.openInventory()
    } else if (this.visit?.npc === message.npc && this.state === 'inventory') {
      this.visit = { ...this.visit, offers: message }
      this.ui.updateTrade(session, this.visit)
    }
    if (message.deal) this.tradeDone(message.deal)
  }

  /** Confirm a completed trade with a short note and a sound; selling also rings the coin chime. */
  private tradeDone({ side, item, count, taler }: TradeDeal) {
    this.ui.feedback(`Handel abgeschlossen: ${count} × ${itemInfo(item)?.name ?? 'Ware'} für ${formatTaler(taler)} Taler.`)
    if (side === 'buy') this.audio.play('craft')
  }

  /** Close the stall when its trader walks off or leaves the view. */
  private keepStall(session: Session) {
    if (!this.visit || this.state !== 'inventory') return
    const trader = this.npcs.figures.find(figure => figure.id === this.visit?.npc)
    if (atStall(session.player.pose.position, trader?.pose.position)) return
    this.playState.pause()
    this.ui.feedback('Der Handel ist beendet. Du bist zu weit vom Stand entfernt.')
  }

  private refreshOnline(active: ActiveIsland, message: Welcome) {
    const { session, interaction } = active
    this.setTemporaryCreative(active, false)
    session.world.refreshReplica(message.deltas)
    session.fire.replace(message.fires)
    this.syncClock(active, message, true)
    session.station = null
    session.closeChest()
    active.legacyPending = message.legacyPending
    if (message.player) session.character.restore(message.player)
    if (active.ride || !bodyClear(session.player.pose.position, session.world.read)) session.player.teleport(message.pose)
    active.ride = undefined
    active.metro = message.metro
    this.renderer.setMetro(message.metro)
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

  private begin(session: Session, source: IslandStart) {
    const started = performance.now()
    this.preview?.dispose()
    this.preview = undefined
    const previewDisposed = performance.now()
    this.diagnostics.task('Startvorschau abbauen', previewDisposed - started)
    this.renderer.setIsland(session.world)
    this.renderer.setMetro(source.metro)
    this.renderer.setMooring(session.world.dock.moored)
    this.diagnostics.task('Insel-Renderer einrichten', performance.now() - previewDisposed)
    this.view.beginIsland()
    this.audio.resetMovement()
    this.arrivalNotice = undefined
    this.recoveringPose = false
    const fail = (error: string) => this.fail(error)
    const chunks = new ChunkManager(session.world, this.renderer, fail,
      () => Boolean(this.voyage) || this.renderer.islandPresented, this.chunkTiming)
    const interaction = new InteractionSystem(session)
    const inventory = new InventoryCommands(session, this.ui, this.audio, source.online)
    this.active = { ...source, session, chunks, interaction, inventory }
    this.pendingSoundtrack = 'arrival'
    this.soundtrackPhase = undefined
    this.soundtrackWeather = undefined
    this.ui.room()
    this.diagnostics.task('Inselwechsel', performance.now() - started)
    if (this.voyage) return
    this.ui.loading('Landschaft entsteht', `${biomeName(session.world.terrain.worldBiome)} · Seed ${session.seed}`)
    this.playState.moveTo('loading')
  }

  private home() {
    if (this.applyingUpdate) return
    this.clearVoyage()
    this.connection?.close()
    this.connection = undefined
    this.adoptJournal(undefined)
    this.ui.achievements.clear()
    this.continuation = undefined
    this.ui.network()
    this.active?.chunks.dispose()
    this.active = undefined
    this.ui.clearIslandMaps()
    this.pendingSoundtrack = undefined
    this.renderer.particles.clear()
    this.renderer.clearFireSources()
    this.blastEffects.clear()
    this.updatePeers([])
    this.clearNpcs()
    this.renderer.setLocalAvatar()
    this.ui.room()
    this.view.invalidateLights()
    this.openHome()
    void this.checkServer()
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
    if ((event.key === 'Escape' || event.code === 'Escape') && this.state === 'pause' && !event.defaultPrevented &&
      this.ui.closeSubdialog()) {
      event.preventDefault()
      event.stopPropagation()
      return
    }
    if (event.code === 'KeyC' && this.state === 'classes' && !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault()
      event.stopPropagation()
      if (!event.repeat) this.closeClasses()
      return
    }
    const close = this.playState.menuKey(event)
    if (close === 'admin') this.closeAdmin()
    else if (close === 'harbor') this.closeHarbor()
    else if (close === 'character-editor') this.closeCharacter()
    else if (close === 'achievements') this.closeAchievements()
    else if (close === 'dialogue') this.closeDialogue()
    else if (close === 'classes') this.closeClasses()
  }

  /** Take over quests that changed during play and announce a new or finished one. */
  private questNews({ quests, offers }: QuestTracker) {
    if (this.quests.advanced(quests)) this.audio.action('quest')
    this.showQuests(quests, offers)
  }

  /** Track the quests under way and mark the NPCs with quests over their heads. */
  private showQuests(quests: readonly QuestView[], offers: readonly number[]) {
    this.quests.update(quests, offers)
    if (this.active) this.updateQuests(this.active.session)
  }

  private updateQuests(session: Session) {
    const { quests, marks } = this.quests.display(session.inventory)
    if (quests !== this.trackedQuests) this.trackQuests(quests)
    this.ui.quests.track(quests)
    this.renderer.setQuestMarks(marks)
  }

  /** Tell the player what got further, and mark the mobs the quests ask for. */
  private trackQuests(quests: readonly QuestView[]) {
    this.ui.combat.progress(questGains(this.trackedQuests, quests))
    this.combat.hunt(questPrey(quests))
    this.trackedQuests = quests
  }

  /** End the dialogue with an NPC and return to free play. */
  private closeDialogue() {
    if (this.state === 'dialogue') this.playState.resume(this.control)
  }

  private useTransit() {
    const active = this.active
    if (this.state !== 'playing' || !active?.online.connected) return
    if (active.ride) {
      const { yaw, pitch } = active.session.player.pose
      active.online.command(isCablewayRide(active.ride) ? { type: 'cableway-exit' } : { type: 'metro-exit', look: { yaw, pitch } })
      return
    }
    const position = active.session.player.pose.position
    const entrance = cablewayEntrance(active.session.world.cableways, position)
    if (entrance) {
      active.online.command({ type: 'cableway-board', line: entrance.route.id, station: entrance.station })
      return
    }
    if (!active.metro) return
    const stop = active.metro.stops.find(stop => nearMetroDoor(position, stop, false, active.metro!.lines[stop.line]) ||
      stop.oppositeRail && nearMetroDoor(position, stop, true, active.metro!.lines[stop.line]))
    if (stop) {
      active.online.command({ type: 'metro-board', stop: stop.id })
      return
    }
    const legacy = active.metro.stops.find(stop => !stop.oppositeRail &&
      (atMetroAccess(position, stop.entrance, 2.3) || atMetroAccess(position, stop.platform, 2.3)))
    if (legacy) active.online.command({ type: 'metro-lift', stop: legacy.id, exit: atMetroAccess(position, legacy.platform, 2.3) })
  }

  /** Sit or lie down where the server settled the figure, remembering where to get up again. */
  private settle(active: ActiveIsland, { pose, rest, cell }: Extract<ServerMessage, { type: 'rest' }>) {
    const { player } = active.session
    active.rest = { ...rest, cell, spot: pose.position, leave: active.rest?.leave ?? [...player.pose.position] }
    player.teleport(pose)
    player.rest = rest
    this.view.motion = 'Idle'
    this.audio.resetMovement()
    active.interaction.reset()
    this.input.releaseActions()
    this.renderer.mark()
    this.updateHud()
  }

  /** Get up to where the figure stood before, or stay on the furniture when that place is blocked by now. */
  private rise(active: ActiveIsland) {
    const { player, world } = active.session
    const leave = active.rest?.leave
    active.rest = player.rest = undefined
    if (leave && bodyClear(leave, world.read)) player.teleport({ ...player.pose, position: leave })
    this.updateHud()
  }

  /** Hold a resting figure on its seat or bed until it moves or the furniture is gone; true while it rests. */
  private keepResting(active: ActiveIsland, movement: Movement) {
    const { rest, session: { player, world } } = active
    if (!rest) return false
    const leaving = movement.jump || movement.descend || movement.forward !== 0 || movement.strafe !== 0
    if (leaving || !offersRest(world.read(...rest.cell))) {
      this.rise(active)
      return false
    }
    player.pose.position = [...rest.spot]
    return true
  }

  private transitHint(active: ActiveIsland) {
    if (active.rest) return 'Leertaste oder Bewegungstaste · Aufstehen'
    const { metro, ride, session } = active
    const time = islandMoment(active, performance.now()).weatherTime
    const position = session.player.pose.position
    if (isCablewayRide(ride)) return cablewayHint(session.world.cableways, position, time, ride)
    if (!ride) {
      const hint = cablewayHint(session.world.cableways, position, time)
      if (hint) return hint
    }
    if (!metro) return
    if (ride) {
      const table = metroTimetable(metro.lines[ride.line])
      const frame = table.frame(ride.car, time)
      return frame.stop === undefined ? 'Aussteigen am nächsten Halt' :
        metroExitHint(metro.stops[frame.stop], metro.stops, frame, session.player.pose.yaw)
    }
    for (const stop of metro.stops) {
      const line = metro.lines[stop.line]
      const returning = !!stop.oppositeRail && nearMetroDoor(position, stop, true, line)
      if (returning || nearMetroDoor(position, stop, false, line)) {
        const table = metroTimetable(line)
        for (let car = 0; car < table.cars; car++) {
          const frame = table.frame(car, time)
          if (frame.stop === stop.id && nearMetroDoor(position, stop, frame.returning, line)) {
            const next = table.journey(car, time).upcoming[0]
            return `R · U${stop.line + 1} einsteigen · Nächster Halt ${metro.stops[next].name}`
          }
        }
        return metroWaitingHint(stop, metro, returning)
      }
      if (!stop.oppositeRail && (atMetroAccess(position, stop.entrance, 2.3) || atMetroAccess(position, stop.platform, 2.3))) {
        return `R · Aufzug · ${stop.name}`
      }
    }
  }

  private openAchievements() {
    if (this.applyingUpdate || !['playing', 'pause', 'home'].includes(this.state)) return
    const active = this.active
    const view = this.onlineJournal ?? { global: readAchievements(undefined) }
    const character = active?.online.characterName ?? avatarName(this.ui.lobby.avatar)
    this.ui.achievements.open(view, character, active?.session.name)
    this.playState.moveTo('achievements')
    this.audio.play('ui')
  }

  private closeAchievements() {
    if (this.state !== 'achievements') return
    if (this.active) this.playState.pause()
    else this.openHome()
  }

  /** Open the sheet on which the player reads about the classes and chooses one. */
  private openClasses() {
    const active = this.active
    if (!active || this.applyingUpdate || (this.state !== 'playing' && this.state !== 'pause')) return
    this.classesFromPlay = this.state === 'playing'
    this.showClasses(active)
    this.playState.moveTo('classes')
    this.audio.play('ui')
  }

  private showClasses(active: ActiveIsland) {
    this.ui.classes.show(this.combat.sheet(performance.now() / 1000), active.online.characterName)
  }

  /** Return from the class sheet to where it was opened: the running game or the pause menu. */
  private closeClasses() {
    if (this.state !== 'classes') return
    if (this.classesFromPlay) this.playState.resume(this.control)
    else this.playState.pause()
  }

  /** The chest of a player on the island, where shots and spells start and arrive. */
  private chestOf(player: string): Vec3 | undefined {
    const pose = player === this.connection?.id ? this.active?.session.player.pose : this.peers.find(peer => peer.id === player)?.pose
    return pose && [pose.position[0], pose.position[1] + 1, pose.position[2]]
  }

  /** Take over the journal of an arrival without announcing the blocks it already holds. */
  private adoptJournal(view?: AchievementView) {
    this.onlineJournal = view
    this.discoveries.reset(view?.global.blocksSeen)
    this.ui.blockJournal(view?.global)
  }

  private achievementUpdate(view: AchievementView, unlocks: Unlock[]) {
    this.discoveries.update(view.global.blocksSeen, performance.now())
    this.ui.blockJournal(view.global)
    if (this.state === 'achievements') this.ui.achievements.update(view)
    if (unlocks.length) {
      this.ui.achievements.announce(unlocks)
      const biome = this.active?.session.world.terrain.biome
      if (biome && this.state === 'playing') this.audio.soundtrack(biome, 'achievement')
    }
  }

  private showPause(detail = 'Fang die Maus oder wähle die Ziehsteuerung zum Weiterspielen.', title = 'Pause', held: boolean) {
    const active = this.active
    if (!active) return
    active.session.station = null
    this.ui.pause(active.session, active.online.avatar, title, detail, this.control, this.pointer.supported, held, this.pointer.fullscreenAvailable,
      active.online.canAdmin)
  }

  private openCharacter(target: CharacterTarget) {
    const active = this.active
    if (this.applyingUpdate || this.applyingCharacter ||
      (target === 'game' ? this.state !== 'pause' || !active : this.state !== 'home')) return
    const avatar = target === 'lobby' ? this.ui.lobby.avatar : active?.online.avatar ?? this.ui.lobby.avatar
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
    const account = this.ui.lobby.usesAccount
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
    this.ui.lobby.setAvatar(avatar, false)
    return writeAvatar(avatar)
  }

  private openAdmin() {
    const active = this.active
    if (this.state !== 'pause' || !active || this.applyingUpdate ||
      !active.online.canAdmin) return
    const { session } = active
    const { biome, width, depth, shape } = session.world.terrain
    this.ui.admin.show(session.name, { seed: session.seed, biome, width, depth, shape }, session.island.environment,
      session.mode === 'collect' ? session.temporaryCreative : undefined, Boolean(session.world.terrain.moon))
    this.ui.admin.players.update(this.peers)
    this.ui.admin.allowTalerGrant(active.online.serverAdmin)
    this.playState.moveTo('admin')
  }

  private closeAdmin() {
    if (this.state === 'admin') this.playState.pause()
  }

  private toggleCreative() {
    const session = this.active?.session
    if (session?.mode !== 'collect') return
    this.administer({ type: 'player-creative', enabled: !session.temporaryCreative })
  }

  private administer(command: IslandAdminCommand) {
    const active = this.active
    const shortcut = this.state === 'playing' && command.type === 'player-creative'
    if ((this.state !== 'admin' && !shortcut) || !active || this.applyingUpdate) return
    const { online } = active
    if (!online.canAdmin) this.adminFeedback('Du hast keine Adminrechte für diese Insel.', true)
    else if (!online.command(command)) this.adminFeedback('Die Inselverwaltung ist gerade nicht erreichbar.', true)
    else if (this.state === 'admin') this.ui.admin.status('Wird übernommen …')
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

  private blur() {
    this.audio.weather()
    this.fps.reset()
    if (this.state === 'playing') {
      this.playState.pause('Das Spiel wurde beim Verlassen des Fensters pausiert.')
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

  private toggleTorch() {
    const session = this.active?.session
    if (this.state !== 'playing' || !session) return
    const equipped = session.offhandTorch
    session.toggleTorch()
    if (!equipped && !session.offhandTorch) this.ui.feedback('Du brauchst eine Fackel im Inventar.')
    else this.audio.play('ui')
  }

  private async openHarbor() {
    const active = this.active
    if (this.state !== 'playing' || !active) return
    const { session } = active
    const { dock } = session.world
    const { position } = session.player.pose
    const rocket = dock.station?.atLanding(position)
    const liner = atHelm(session)
    if (!rocket && !liner && !dock.atLanding(position)) {
      this.ui.feedback(dock.station?.lunar ? 'Geh zur Rakete in der Mitte des Mondes.' :
        dock.station ? 'Geh zum Bootssteg oder zur Rakete am Seitensteg.' : 'Geh zum Ende des Bootsstegs an der Südküste.')
      return
    }
    session.station = null
    this.ui.harbor.open(session, rocket ? 'rocket' : liner ? 'liner' : 'boat')
    this.playState.moveTo('harbor')
    this.audio.play('ui')
    const list = new AbortController()
    this.islandList = list
    try {
      if (rocket) {
        const routes = await flights(active.online.code, list.signal)
        if (!list.signal.aborted) this.ui.harbor.flights(routes)
      } else {
        const chart = await islands(active.online.code, list.signal, liner)
        if (!list.signal.aborted) this.ui.harbor.destinations(chart)
      }
    } catch {
      if (!list.signal.aborted) this.ui.harbor.unavailable()
    }
  }

  private closeHarbor() {
    if (this.state === 'harbor') this.playState.pause()
  }

  private startVoyage(destination: TravelDestination, origin?: ChartPoint) {
    const active = this.active
    if (this.state !== 'harbor' || !active) return
    if ('code' in destination && destination.code === active.online.code) return
    if (!active.online.connected) {
      this.ui.feedback('Die Reise wartet auf die Serververbindung.')
      return
    }
    if ('rocket' in destination) {
      this.voyage = new RocketFlight(destination)
      this.voyage.skipping = this.reducedMotion.matches
    } else {
      if (!origin) return
      this.voyage = this.seaPassage(active, destination, origin)
    }
    if (this.voyage instanceof LinerPassage) this.castOff(active.session)
    this.renderer.setLocalAvatar()
    this.renderer.setPeers([])
    this.renderer.particles.clear()
    this.ui.harbor.voyage(this.voyage.title, this.voyage.label(active.session.name), 0)
    this.playState.depart()
    this.audio.play('ui')
  }

  private seaPassage(active: ActiveIsland, destination: Destination, origin: ChartPoint) {
    const { session } = active
    const { dock, terrain } = session.world
    const { time, weatherTime, windTravel } = islandMoment(active, performance.now())
    const weather = { ...session.localWeather(weatherTime, time), flash: 0, thunder: undefined }
    const departure = { time, weatherTime, windTravel: [...windTravel] as [number, number] }
    if (destination.liner) return new LinerPassage(destination, origin, weather, departure)
    return new Voyage(destination, time, dock.moored, origin, weather, Math.max(terrain.width, terrain.depth), departure,
      islandFocus(terrain, dock.moored), this.view.playerCamera(session, 0))
  }

  /** The liner whose model sails this passage. The WebGPU prototype draws no model, so there only the camera travels. */
  private sailingLiner(session: Session) {
    return this.renderer.engine === 'webgl' ? mooredLiner(session) : undefined
  }

  /** Ready the model of the liner the player sails in, which leaves the berth in place of the moored ship. */
  private castOff(session: Session) {
    const liner = this.sailingLiner(session)
    this.renderer.setLinerModel(liner && linerModel(liner))
    this.blowWhistle(session)
  }

  private blowWhistle({ player: { pose } }: Session) {
    this.audio.resonate(WHISTLE_BLAST, { cell: pose.position, listener: pose }, 'pipe')
  }

  private skipVoyage() {
    if (this.state !== 'sailing' || !this.voyage || this.voyage.skipping) return
    this.voyage.skipping = true
    this.playState.requestPointer()
  }

  private switchIsland() {
    this.trackedQuests = []
    this.ui.clearIslandMaps()
    this.audio.stopSoundtrack()
    this.ui.achievements.clear()
    this.active?.chunks.dispose()
    this.renderer.particles.clear()
    this.renderer.clearFireSources()
    this.updatePeers([])
    this.clearNpcs()
    this.view.invalidateLights()
    if (this.voyage) this.voyage.accepted = true
  }

  private updatePeers(peers: readonly Peer[]) {
    this.peers = peers
    this.renderer.setPeers(peers)
    this.ui.islandMap.setPeers(peers)
    if (this.state === 'admin') this.ui.admin.players.update(peers)
  }

  private clearNpcs() {
    this.renderer.unicorns.snapshots.receive(0)
    this.npcs.clear()
    this.renderer.setNpcs([])
    this.combat.clear()
  }

  private clearVoyage() {
    this.voyage = undefined
    this.renderer.setVoyage()
    this.renderer.setLinerModel()
  }

  private openInventory(station: Vec3 | null = null, chest: Vec3 | null = null, heat = 0) {
    if ((this.state !== 'playing' && this.state !== 'dialogue') || !this.active) return
    const { session } = this.active
    session.station = station
    session.furnaceHeat = heat
    session.chest = chest
    session.advance(3)
    this.playState.moveTo('inventory')
    this.ui.showInventory(session, this.control, this.visit)
    if (chest) this.audio.play('open', session.world.read(...chest))
    else this.audio.play('ui')
  }

  /** A number key or the wheel: an ability while the ability bar is active, otherwise a slot of the hotbar. */
  private pressSlot(value: number, relative: boolean) {
    const active = this.active
    if (!relative && active && this.state === 'playing' && this.combat.press(value, combatStand(active.session), performance.now() / 1000)) return
    this.select(value, relative)
  }

  /** A click on an ability uses it, also while the number keys choose slots. */
  private clickAbility(slot: number) {
    if (this.state !== 'playing') return
    if (!this.combat.barActive) this.combat.toggleBar()
    this.pressSlot(slot, false)
  }

  private select(value: number, relative: boolean) {
    if (!this.active) return
    const { session, interaction } = this.active
    const before = session.selected
    session.select(relative ? before + value : value)
    if (session.selected !== before) this.audio.action('tick')
    interaction.stopMining()
    if (this.state === 'inventory') this.ui.updateInventory(session)
    else this.updateHud()
  }

  private get inventory() { return this.state === 'inventory' ? this.active?.inventory : undefined }

  private toggleGlider() {
    if (!this.active) return
    const { player } = this.active.session
    const result = player.toggleGlider()
    if (result === 'airless') {
      this.ui.feedback('Ohne Luft trägt dich der Gleitschirm nicht.')
      return
    }
    if (result === 'unavailable') {
      this.ui.feedback('Öffne den Schirm in der Luft mit etwas Platz um dich herum.')
      return
    }
    this.audio.action(result === 'opened' ? 'unfold' : 'fold')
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
    if (key === 'engine') {
      if (!this.optimizing && (value === 'webgpu' || value === 'webgl')) void this.engine.select(value)
      return
    }
    this.prefs[key] = value
    writePreferences(this.prefs)
    this.ui.preferences(this.prefs)
    if (key === 'volume' || key === 'muted' || key === 'audioLevels') this.audio.configure(this.prefs)
    if (key === 'distance' || isGraphicsSetting(key)) this.resize()
    if (key === 'lodQuality') this.renderer.setLodQuality(this.prefs.lodQuality)
    if (key === 'view') {
      this.view.resetCamera()
      if (this.state === 'playing') this.ui.feedback(this.prefs.view === 'third' ? 'Drittperson' : 'Ego-Ansicht')
    }
  }

  /** Replace all graphics preferences at once and reconfigure the renderer a single time. */
  private applyGraphics(graphics: Preferences) {
    Object.assign(this.prefs, graphics)
    writePreferences(this.prefs)
    this.ui.preferences(this.prefs)
    this.resize()
  }

  /**
   * Pick the best slider stage for this hardware: the graphics chip sets the starting stage, short measurements of
   * the current view climb or descend from there, within the frame budget of the chosen goal. Without a loaded
   * island the chip alone decides.
   */
  private async optimizeGraphics() {
    if (this.optimizing) return
    this.optimizing = true
    const chip = this.renderer.gpuName || 'unbekannter Grafikchip'
    const start = gpuTier(chip)
    try {
      if (!this.active || this.contextLost) {
        this.applyGraphics(applyPreset(this.prefs, start))
        this.ui.optimalStatus(`${graphicsPresets[start].label} nach Grafikchip (${chip}). Für eine Messung zuerst eine Insel betreten.`, false)
        return
      }
      this.ui.optimalStatus(`${chip} · Bildwiederholrate wird gemessen …`, true)
      const refresh = await measureRefreshRate()
      const budget = targetFrameTime(this.prefs.optimalTarget, refresh)
      const results: string[] = []
      const stage = await chooseStage(start, async index => {
        const { label } = graphicsPresets[index]
        this.ui.optimalStatus(`${chip} · misst ${label} …`, true)
        await nextFrame()
        const milliseconds = await this.renderer.measureFrames(applyPreset(this.prefs, index), this.prefs.distance,
          () => this.draw(performance.now(), 0, 0))
        results.push(`${label} ${milliseconds.toFixed(1)} ms`)
        return milliseconds
      }, budget)
      this.applyGraphics(applyPreset(this.prefs, stage))
      this.ui.optimalStatus(`Optimal: ${graphicsPresets[stage].label} für ${Math.round(1000 / budget)} fps auf ${chip}. ` +
        `Gemessen: ${results.join(' · ')}.`, false)
    } catch (error) {
      this.diagnostics.error('Grafikautomatik', error)
      this.ui.optimalStatus('Die Grafikstufe konnte nicht ermittelt werden.', false)
    } finally {
      this.optimizing = false
    }
  }

  /** Render the current view once more in the photo settings and download it. */
  private async takePhoto() {
    if (!this.active || this.contextLost) return
    this.ui.feedback('Foto wird gerendert …')
    const photo = await this.renderer.capturePhoto(photoGraphics(this.prefs), this.prefs.distance,
      () => this.draw(performance.now(), 0, 0, true))
    if (!photo) {
      this.ui.feedback('Das Foto war zu groß für den Grafikspeicher. Wähle eine kleinere Fotoauflösung.')
      return
    }
    savePhoto(photo)
    this.ui.feedback('Foto gespeichert.')
  }

  private returnToStart() {
    if (!this.active || this.state !== 'pause' || this.applyingUpdate) return
    if (!this.active.online.command({ type: 'return' })) this.ui.feedback('Die Verbindung zum Spielserver fehlt.')
  }

  /**
   * Whether the columns within `radius` chunks around `position` have arrived and the center column, or with
   * `detailedLanding` every one of them, is meshed.
   */
  private ready(active: ActiveIsland, position: Vec3, detailedLanding = false, radius = 1) {
    const { world } = active.session
    const x = chunkOf(position[0])
    const z = chunkOf(position[2])
    for (let dz = -radius; dz <= radius; dz++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (!world.contains((x + dx) * SIZE, (z + dz) * SIZE)) continue
        const column = world.columns.get(columnKey(x + dx, z + dz))
        if (!column?.data || ((detailedLanding || !dx && !dz) && column.meshed !== column.revision)) return false
      }
    }
    return true
  }

  private completeLoad(active: ActiveIsland) {
    if (!active.online.connected) return
    const { session } = active
    const { world, player } = session
    const position = player.pose.position
    active.chunks.update(position, this.prefs.distance, undefined, true)
    if (!this.renderer.islandPresented || !this.ready(active, position)) return
    if (!this.ready(active, position, true, Math.min(SHADER_WARMUP_RADIUS, this.prefs.distance)) ||
      !this.renderer.warmShaders()) {
      this.ui.loading('Shader werden vorbereitet',
        'Beim ersten Start mit diesen Grafikeinstellungen dauert das etwas länger.')
      return
    }
    if (!bodyClear(position, world.read)) {
      if (this.recoveringPose) {
        if (this.arrivalNotice) this.fail('Der Spielserver konnte keinen freien Standort finden.')
      } else if (active.online.command({ type: 'return' })) {
        this.recoveringPose = true
        this.ui.loading('Startpunkt wird gesucht', 'Der gespeicherte Standort ist versperrt.')
      }
      return
    }
    this.recoveringPose = false
    const arrival = this.arrivalNotice
    this.arrivalNotice = undefined
    if (arrival && this.revived) {
      this.revived = false
      return this.playState.revive(arrival.detail, arrival.title)
    }
    this.playState.pause(arrival?.detail ?? (active.legacyPending
      ? LEGACY_INVENTORY : 'Wähle deine Maussteuerung und erkunde die Landschaft.'),
      arrival?.title ?? 'Bereit zum Erkunden')
  }

  private playAtmosphereCue(session: Session, time: number, weather: string) {
    const phase = time >= DAY_LENGTH / 2 ? 'night' : time < DAY_LENGTH / 12 ? 'dawn' : 'day'
    const biome = session.world.terrain.biome
    if (this.soundtrackPhase && this.soundtrackPhase !== phase && phase !== 'day') this.audio.soundtrack(biome, phase)
    if (this.soundtrackWeather && this.soundtrackWeather !== weather) this.audio.soundtrack(biome, 'weather')
    this.soundtrackPhase = phase
    this.soundtrackWeather = weather
  }

  private syncClock({ session, clock }: Pick<ActiveIsland, 'session' | 'clock'>,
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
    const { session, interaction, metro, ride } = this.active
    const sighting = this.renderer.unicorns.sighting(session.player.eye, session.player.direction, interaction.hit?.distance)
    this.ui.hud.render(session, interaction, this.control, this.prefs.tutorial, this.playState.needsPointer, this.transitHint(this.active), sighting)
    if (ride && !isCablewayRide(ride) && metro) {
      const time = islandMoment(this.active, performance.now()).weatherTime
      const { previous, atStation, upcoming } = metroTimetable(metro.lines[ride.line]).journey(ride.car, time)
      this.ui.hud.metroJourney({ line: ride.line, from: metro.stops[previous].name, atStation,
        upcoming: upcoming.map(id => metro.stops[id].name) })
    } else this.ui.hud.metroJourney()
    this.ui.hud.weather(weather ?? session.localWeather().label)
    this.updateQuests(session)
    this.ui.harbor.compass(session, atHelm(session))
    this.ui.minimap.render(session.player.pose, this.combat.dangers)
  }

  private frame = (now: number) => {
    requestAnimationFrame(this.frame)
    const elapsed = this.lastFrame ? (now - this.lastFrame) / 1000 : 0
    this.lastFrame = now
    if (document.hidden || this.contextLost || this.optimizing) return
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
    const { width, height, shader, imageLook, antialiasing, textureResolution, detailTextureResolution, hires, detailPending, weatherQuality } = this.renderer.stats
    const { lodQuality, quality, distance, muted, rayTracing, textureFilter } = this.prefs
    const world = this.active?.session.world
    const island = world ? ` | Serverinsel · ${biomeName(world.terrain.worldBiome)} · ${world.width} × ${world.depth}` : ''
    const detail = detailPending ? ' + Textur wird erstellt' :
      detailTextureResolution ? ` + ${detailTextureResolution} px ${hires ? 'HiRes' : 'Nahdetails'}` : ''
    const engine = this.renderer.nativeTerrain ? 'WebGPU (natives Gelände)' :
      this.renderer.engine === 'webgpu' ? 'WebGPU (Prototyp)' : 'WebGL 2'
    const graphics = `${engine} · Grafik ${quality} · Shader ${shader} · Wetterqualität ${weatherQuality} · Geländestrahlen ${rayTracing ? 'an' : 'aus'} · Texturen ${textureResolution} px${detail} · Filter ${textureFilter}× · ${imageLook} · Kantenglättung ${antialiasing ? 'an' : 'aus'}`
    return this.diagnostics.text(`Client ${CLIENT_VERSION || 'Entwicklung'} | ${width} × ${height} | ${graphics} · LOD ${lodQuality} · Detail ${distance} · Ton ${muted ? 'stumm' : 'an'}${island}`)
  }

  /** Advance and render one frame; a `photo` frame leaves out hands, tools and block markers. */
  private draw(now: number, elapsed: number, realElapsed: number, photo = false) {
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
    const { player } = session
    const scene = islandMoment(active, now)
    const { ride, metro } = active
    let ahead: Vec3 | undefined
    if (isCablewayRide(ride)) {
      const route = session.world.cableways.find(route => route.id === ride.line)
      if (route) {
        const frame = cablewayFrame(route, scene.weatherTime, ride.car)
        const look = active.wagonView ? turnWithWagon(player.pose, active.wagonView, frame) : player.pose
        player.teleport({ ...look, position: cablewaySeat(frame, ride.seat) })
        active.wagonView = { yaw: frame.yaw, pitch: 0 }
        ahead = cablewayFrame(route, scene.weatherTime + 1.2, ride.car).position
      }
    } else if (ride && metro) {
      const timetable = metroTimetable(metro.lines[ride.line])
      const frame = timetable.frame(ride.car, scene.weatherTime, ride.wagon)
      ahead = timetable.frame(ride.car, scene.weatherTime + 1.2, ride.wagon).position
      const look = active.wagonView ? turnWithWagon(player.pose, active.wagonView, frame) : player.pose
      player.teleport({ ...look, position: metroSeat(frame, ride) })
      active.wagonView = frame
    }
    if (this.playState.frameMode === 'map') {
      if (ride && now >= this.hudTime) {
        this.hudTime = now + 80
        this.ui.islandMap.updatePlayerPosition()
      }
      return
    }
    const loading = this.state === 'loading' && !this.applyingUpdate
    if (loading) this.completeLoad(active)
    const frameMode = this.playState.frameMode
    if (!loading && (frameMode === 'play' || frameMode === 'menu')) {
      chunks.update(player.pose.position, ahead ? Math.min(6, this.prefs.distance) : this.prefs.distance, ahead)
    }
    this.diagnostics.mark('Chunks')
    const weather = session.localWeather(scene.weatherTime, scene.time)
    this.playState.advanceFrame(elapsed, dt => this.simulate(active, dt, scene, weather))
    this.diagnostics.mark('Simulation')
    if (photo) this.renderer.mark()
    else if (this.state === 'playing') {
      this.renderer.mark(interaction.hit ?? undefined, interaction.preview, session.world.read,
        this.input.miningHeld ? interaction.progress : 0)
      if (now >= this.hudTime) {
        this.hudTime = now + 85
        this.updateHud(weather.label)
        this.playAtmosphereCue(session, scene.time, weather.label)
      }
    }
    this.renderer.setViewZoom(this.dialogue.frame(elapsed, player.pose, player.eye) *
      this.view.speedZoom(elapsed, ride ? 0 : player.travelSpeed, this.reducedMotion.matches))
    this.diagnostics.mark('Vorbereitung')
    this.view.draw(active, scene, weather, { now, elapsed, animation: this.animation, playing: this.state === 'playing',
      blend: this.playState.frameBlend, reducedMotion: this.reducedMotion.matches, photo,
      bite: this.state === 'playing' ? this.meal.bite : undefined,
      frames: freshStats && this.prefs.debug ? this.fps : undefined })
    this.diagnostics.mark('Renderer')
    this.view.fight(this.combat.engaged)
    this.ui.achievements.hold(this.combat.fighting)
    if (this.state === 'playing') this.combat.show(now / 1000, session.offshore.health, combatStand(session))
    this.ui.combat.frame(elapsed, point => this.renderer.onScreen(point))
    if (this.state === 'loading' && !this.applyingUpdate) this.ui.loadingLandscape(this.renderer.hasIslandBackdrop)
  }

  private drawVoyage(active: ActiveIsland, voyage: Journey, now: number, elapsed: number, realElapsed: number) {
    const destinationReady = voyage.accepted || Boolean(voyage.failure)
    const { session } = active
    const { dock, terrain } = session.world
    const rocket = voyage instanceof RocketFlight
    const berth = voyage instanceof Voyage ? dock.position : session.player.pose.position
    if (voyage.phase === 'departure' || destinationReady) active.chunks.update(berth, this.prefs.distance)
    this.diagnostics.mark('Chunks')
    const ready = destinationReady && (voyage.skipping || this.renderer.islandPrepared) &&
      this.ready(active, berth, !voyage.skipping && !voyage.failure)
    const leg = voyage.phase
    const next = voyage instanceof Voyage ?
      voyage.advance(realElapsed, ready, dock.moored, Math.max(terrain.width, terrain.depth), () => islandFocus(terrain, dock.moored)) :
      voyage.advance(realElapsed, ready)
    if (next === 'landed' && voyage.skipping) return this.finishVoyage(active, voyage)
    if (voyage instanceof LinerPassage && leg === 'sea' && voyage.berthing) this.blowWhistle(session)
    const camera = () => this.view.playerCamera(session, elapsed)
    const shot = rocket ? dock.station && voyage.view(camera(), dock.station) :
      voyage instanceof LinerPassage ? linerShot(voyage, this.sailingLiner(session), camera()) :
      voyage.berthing ? voyage.islandFrame(camera(), session.player.pose) : voyage.islandFrame()
    if (!shot) {
      voyage.failure = 'Die Raketenstation ist nicht mehr verfügbar.'
      return this.finishVoyage(active, voyage)
    }
    const { eye, yaw, pitch, progress, arrivalProgress } = shot
    if (next === 'transfer') {
      if (!voyage.failure && !active.online.sail(voyage.destination)) voyage.failure = 'Die Verbindung zum Ziel ist nicht verfügbar.'
    }
    const name = destinationReady ? active.session.name : voyage.title
    const port = rocket ? 'Raketenstation' : voyage instanceof LinerPassage ? 'Ozeankai' : 'Bootssteg'
    const phase = voyage.skipping ? `${port} wird geladen …` : voyage.label(session.name)
    this.ui.harbor.voyage(name, phase, progress, voyage.skipping)
    this.renderer.setVoyage(shot, active.online.avatar)
    const scene = islandMoment(active, now)
    const engine = 'rocket' in shot ? shot.rocket : undefined
    const localWeather = () => session.localWeather(scene.weatherTime, scene.time)
    const { weather, environment } = rocket ?
      { weather: engine?.space ? blendWeather(localWeather(), orbitalWeather, engine.space) : localWeather(), environment: scene } :
      voyageEnvironment(voyage, arrivalProgress, scene, localWeather)
    this.view.lightSources(session, now)
    this.view.weatherSound(weather, session, eye, this.animation, !rocket && !voyage.berthing, engine)
    this.diagnostics.mark('Vorbereitung')
    this.renderer.render(eye, yaw, pitch, environment.time, this.animation, false, elapsed, weather, session.world, environment)
    this.diagnostics.mark('Renderer')
    if (next === 'landed') this.finishVoyage(active, voyage)
  }

  private finishVoyage(active: ActiveIsland, voyage: Journey) {
    if (voyage instanceof Voyage) this.renderer.setMooring(active.session.world.dock.moored, voyage.skipping && voyage.failure ? 0 : Math.PI)
    this.clearVoyage()
    if (active.online.connected) this.playState.arrive()
    else {
      this.playState.moveTo('pause')
      this.showPause('Die Verbindung zum Spielserver wird wiederhergestellt.', 'Pause', false)
    }
    const arrival = voyage.failure ?? this.arrivalNotice?.detail ??
      (active.legacyPending ? LEGACY_INVENTORY : `Angekommen auf ${active.session.name}`)
    this.arrivalNotice = undefined
    this.ui.feedback(arrival)
  }

  /** The use action talks to the aimed NPC instead of building or operating the block behind it. */
  private talkTo(active: ActiveIsland, npc: number, actions: { place: boolean; interact: boolean }) {
    if (actions.interact) active.online.command({ type: 'talk', npc })
    actions.place = actions.interact = false
  }

  /** Move the figure by one step of the player's input and name the motion its figure shows. */
  private walk({ session, metro }: ActiveIsland, movement: Movement, dt: number, scene: IslandMoment, air?: FlightAir) {
    const { player } = session
    const moved = player.step(movement, dt, transitObstacle(metro, session.world.cableways, player.pose.position, scene.weatherTime), air)
    this.audio.move(player, session.world, movement.fast)
    if (player.landing) this.view.land(player.landing)
    this.view.motion = player.flying ? 'Fly' : player.swimming ? 'Swim' : !player.grounded ? 'Jump'
      : moved > .005 ? movement.fast ? 'Run' : 'Walk' : 'Idle'
    session.moved(moved)
  }

  private simulate(active: ActiveIsland, dt: number, scene: IslandMoment, weather: WeatherFrame) {
    if (active.ride) return
    const { session, interaction } = active
    const movement = this.input.movement()
    movement.fast &&= session.canSprint
    const { player } = session
    const air = player.gliding ? session.island.flightAir.sample(player.pose.position, scene, weather) : undefined
    if (!this.keepResting(active, movement)) this.walk(active, movement, dt, scene, air)
    this.renderer.particles.update(dt)
    if (air?.source === 'thermal' && player.gliding) this.renderer.particles.updraft(player.eye, player.direction, air, dt)
    const { strike, ...actions } = this.input.actions()
    const previous = interaction.hit
    interaction.aim()
    const hit = interaction.hit
    if (previous && (!hit || previous.block !== hit.block || !sameCell(previous.cell, hit.cell))) interaction.stopMining()
    const npc = aimNpc(player.eye, player.direction, this.npcs.figures, hit?.distance ?? Infinity)
    this.renderer.focusNpc(npc)
    if (npc !== undefined) this.talkTo(active, npc, actions)
    // A mob in the way is struck instead of the block behind it.
    const mob = npc === undefined ? this.combat.aim(combatStand(session), player.direction, hit?.distance) : this.combat.aim()
    if (mob !== undefined) {
      if (strike) {
        this.combat.strike(mob)
        this.view.swing(this.animation)
      }
      actions.mine = actions.held = false
      interaction.stopMining()
    }
    if (this.meal.step(session, dt, this.input.useHeld && npc === undefined, hit?.block)) actions.place = actions.interact = false
    if ((actions.mine || actions.interact) && this.view.swing(this.animation) && actions.mine && hit && !session.creative) {
      this.blockEffects.chip(session, hit)
    }
    active.online.step(dt, { ...actions, eat: this.meal.eating, held: session.creative ? undefined : actions.held,
      slot: session.selected, pose: player.pose, item: session.selectedId, motion: this.view.motion,
      glide: player.glidePose, rest: player.rest, offhandTorch: session.offhandTorch, target: hit?.cell ?? null })
  }

}

/** Where the player's character stands and looks, for choosing and aiming at mobs. */
function combatStand({ world, player }: Session): CombatStand {
  return { position: player.pose.position, yaw: player.pose.yaw, eye: player.eye, read: world.read }
}

/** The ocean liner the player stands aboard, as the island surveys her. */
function mooredLiner({ world, player: { pose: { position } } }: Session) {
  const site = world.prefabAt(position)
  return site?.design.id === LINER_ID ? site : undefined
}

/** The shot of a liner passage with the mooring of the `liner` in sight, who hides while her model sails. */
function linerShot(passage: LinerPassage, liner: ReturnType<typeof mooredLiner>, helm: Pose) {
  const mooring = liner && linerMooring(liner)
  return { ...passage.view(helm, mooring), mooring }
}

/** Whether the player stands at the wheel of an ocean liner moored at the island. */
function atHelm({ world, player: { pose: { position } } }: Session) {
  return linerAtHelm(world.prefabAt(position), position)
}
