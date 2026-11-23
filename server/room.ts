import { Fires } from '../src/game/fire'
import { IslandSimulation } from '../src/game/island-simulation'
import { craftRecipe, recipes } from '../src/game/crafting'
import { InteractionSystem } from '../src/game/interaction'
import { bodyClear, bodyIntersects, bodyIntersectsBlock } from '../src/game/player'
import type { Pose } from '../src/game/player'
import { Session, startPose } from '../src/game/session'
import type { Mode } from '../src/game/session'
import type {
  CharacterProgress, ChestCommand, Command, FlowChange, Input, Peer, PlayerProgress, Profile, RoomRecord, ServerMessage, StoredPlayer, Welcome,
} from '../src/multiplayer/protocol'
import { ROOM_SIZE } from '../src/multiplayer/protocol'
import { GENERATOR_VERSION, cellIndex, chunkOf, sameCell } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { World } from '../src/world/world'
import { DAY_LENGTH, timeForSky } from '../src/world/night-sky'
import { advanceWind, IslandWeather } from '../src/world/weather'
import type { WindTravel } from '../src/world/weather'
import { islandName } from './island-name'
import { inheritInventory, isCharacter } from './character-progress'
import { creativeStatus, dockArrival } from '../src/world/island-admin'
import type { IslandAdminCommand, IslandLayout } from '../src/world/island-admin'

interface Member {
  view: Peer
  send: (message: ServerMessage) => void
  session: Session
  interaction: InteractionSystem
  input?: Input
  column?: string
  account?: string
  admin?: true
  positionKey?: string
  revision: number
  menu: boolean
  held?: Input
  holdTime: number
  progress: number
  progressTarget: Vec3 | null
  progressSlot: number
}

const QUIET = { mine: false, place: false, force: false }
interface ArrivalProgress { current?: CharacterProgress; legacyPending?: true }
interface Arrival {
  dock?: true
  resume?: Pose
  islandRevision?: number
  admin?: boolean
  rememberPosition?: boolean
  progress?: () => ArrivalProgress
}

export class Room {
  private readonly members = new Map<string, Member>()
  private island: IslandSimulation
  private get world() { return this.island.world }
  private get fire() { return this.island.fire }
  private readonly waterChanges = new Map<number, FlowChange>()
  private time: number
  private weatherTime: number
  private windTravel: WindTravel
  private weather: IslandWeather
  readonly code: string
  readonly name: string
  readonly mode: Mode
  private readonly location: RoomRecord['location']
  private readonly owner: RoomRecord['owner']
  private islandRevision: number
  private readonly players: Map<string, StoredPlayer>
  private readonly positions: Map<string, Pose>
  dirty = true

  constructor(record: RoomRecord) {
    this.code = record.code
    this.name = islandName(record)
    this.mode = record.mode ?? 'free'
    this.location = record.location
    this.owner = record.owner
    this.islandRevision = record.islandRevision ?? 0
    this.players = new Map(Object.entries(record.players ?? {}))
    this.positions = new Map(Object.entries(record.positions ?? {}))
    this.time = record.time
    this.weatherTime = record.weatherTime ?? 0
    this.windTravel = record.windTravel ?? [0, 0]
    const world = new World(record.code, record.seed, record.deltas, record.generator, true, record.chests, record.width, record.shape, record.biome)
    this.island = new IslandSimulation(world, new Fires(world, record.fires))
    this.weather = new IslandWeather(this.world.seed, this.world.terrain.biome)
    this.weather.setOverride(record.weatherOverride ?? null)
    this.weather.skyOverride = record.skyOverride ?? null
    this.bindWorld()
  }

  private bindWorld() {
    this.world.onFlow = (x, y, z, level) => {
      this.dirty = true
      this.waterChanges.set(cellIndex(x, y, z), [x, y, z, level])
    }
    this.world.onEdit = (x, y, z, block, falling, driftFrom) => {
      this.dirty = true
      this.waterChanges.delete(cellIndex(x, y, z))
      this.broadcast({ type: 'block', cell: [x, y, z], block, falling, driftFrom })
      for (const member of this.members.values()) {
        const station = member.session.station
        const cell: Vec3 = [x, y, z]
        if (station && sameCell(station, cell) && !member.session.activeStation) {
          member.session.station = null
          this.syncPlayer(member)
        }
        if (member.session.chest && sameCell(member.session.chest, cell) && !member.session.activeChest) this.closeChest(member)
      }
    }
  }

  get size() { return this.members.size }
  get revision() { return this.islandRevision }

  join(id: string, profile: Profile, send: Member['send'], account?: string, options: Arrival = {}): Welcome {
    if (this.size >= ROOM_SIZE) throw new Error('Dieser Raum ist voll.')
    if (this.mode === 'collect' && !account) throw new Error('Lade die Seite neu, um dem Survival-Raum beizutreten.')
    if (account && [...this.members.values()].some(member => member.account === account)) {
      throw new Error('Dieser Spieler ist bereits im Raum.')
    }
    const session = new Session(this.code, this.name, this.world.seed, this.mode, undefined, this.island)
    const arrival = this.mode === 'collect' ? options.progress?.() : undefined
    const saved = arrival ? arrival.current : this.mode === 'collect' && account ? this.players.get(account) : undefined
    if (saved) session.character.restore(saved)
    const positionKey = options.rememberPosition ? account : undefined
    const savedPose = positionKey ? this.positions.get(positionKey) : undefined
    const resume = (options.islandRevision ?? 0) === this.islandRevision ? options.resume : undefined
    const atDock = options.dock || (this.islandRevision > 0 && !resume && !savedPose)
    const pose = atDock ? this.spawnDock() : this.arrivalPose(session, resume ?? savedPose)
    session.player.teleport(pose)
    const view: Peer = { ...profile, id, pose, motion: 'Idle', strike: 0 }
    const admin = options.admin || (account !== undefined && account === this.owner) ? true : undefined
    const member = { view, send, session, account, admin, positionKey, revision: saved?.revision ?? 0,
      menu: Boolean(atDock || resume || savedPose), holdTime: 0,
      progress: 0, progressTarget: null, progressSlot: 0 } satisfies Omit<Member, 'interaction'>
    const joined: Member = { ...member, interaction: this.interaction(member) }
    this.members.set(id, joined)
    this.rememberPosition(joined)
    return this.welcome(joined, arrival?.legacyPending)
  }

  private interaction(member: Omit<Member, 'interaction'>) {
    const { session, view, send } = member
    return new InteractionSystem(session, {
      notice: message => send({ type: 'notice', message }),
      changed: () => {
        view.strike++
        this.syncFire()
        this.syncPlayer(this.members.get(view.id)!)
      },
      fireChanged: () => {
        view.strike++
        this.syncFire()
      },
      useStation: cell => {
        session.station = cell
        this.stop(this.members.get(view.id)!)
        send({ type: 'station', cell })
      },
      useChest: cell => this.openChest(this.members.get(view.id)!, cell),
      occupied: (cell, box, block) => [...this.members.values()].some(other =>
        other.view.id !== view.id && (block === undefined ? bodyIntersects(other.view.pose.position, cell, box) :
          bodyIntersectsBlock(other.view.pose.position, cell, block, this.world.read))),
    })
  }

  private welcome(member: Member, legacyPending?: true, reset?: true): Welcome {
    return { type: 'welcome', id: member.view.id, pose: member.view.pose, code: this.code, mode: this.mode, seed: this.world.seed,
      island: this.name, islandRevision: this.islandRevision, admin: member.admin, reset,
      generator: this.world.terrain.version, width: this.world.width, shape: this.world.terrain.shape,
      biome: this.world.terrain.biomeOverride,
      time: this.time, weatherTime: this.weatherTime, weatherOverride: this.weather.override, skyOverride: this.weather.skyOverride,
      deltas: Array.from(this.world.snapshot()), windTravel: this.windTravel,
      fires: this.fire.snapshot(), player: this.mode === 'collect' ? member.session.character.snapshot() : undefined,
      legacyPending }
  }

  /** Commit legacy removal with the replacement checkpoint so a retry cannot duplicate the items. */
  claimLegacy(account: string, current: CharacterProgress | undefined, legacyKey: string | undefined,
    commit: () => boolean): ArrivalProgress {
    if (!legacyKey || legacyKey === account) return { current }
    const legacy = this.players.get(legacyKey)
    if (!legacy || isCharacter(legacy)) return { current }
    const inherited = inheritInventory(current, legacy)
    if (!inherited) return { current, legacyPending: true }
    const previous = this.players.get(account)
    this.players.set(account, inherited)
    this.players.delete(legacyKey)
    if (commit()) return { current: inherited }
    if (previous) this.players.set(account, previous)
    else this.players.delete(account)
    this.players.set(legacyKey, legacy)
    throw new Error('Das frühere Inselinventar konnte nicht gespeichert werden.')
  }

  leave(id: string) {
    return this.members.delete(id)
  }

  departure(id: string): Profile {
    const member = this.members.get(id)
    if (!member || !this.world.dock.atLanding(member.view.pose.position)) throw new Error('Du kannst nur am Anleger ablegen.')
    const { name, avatar } = member.view
    return { name, avatar }
  }

  input(id: string, input: Input) {
    const member = this.members.get(id)
    if (!member || member.menu) return
    const { session } = member
    if (!session.creative) {
      if (input.slot === undefined || input.motion === 'Fly') return
      session.select(input.slot)
      member.held = input.held && input.mine ? input : undefined
      member.holdTime = .18
    } else if (!session.assign(0, input.item)) return
    const pending = member.input
    member.view.pose = input.pose
    member.view.motion = input.motion
    member.session.player.pose = input.pose
    this.rememberPosition(member)
    if (input.mine || input.place) {
      const sameUse = input.place && pending?.interact && pending.target && input.target &&
        input.slot === pending.slot && input.item === pending.item && input.force === pending.force && sameCell(input.target, pending.target)
      member.input = { ...input, interact: sameUse ? true : input.interact }
    }
    else if (pending && (pending.item !== input.item || pending.slot !== input.slot ||
      (!session.creative && !input.held && pending.held) ||
      pending.target?.some((value, axis) => value !== input.target?.[axis]))) {
      member.input = undefined
    }
  }

  command(id: string, command: Command) {
    const member = this.members.get(id)
    if (!member) return
    const { session } = member
    if (command.type === 'stop') this.stop(member)
    else if (command.type === 'resume') {
      member.menu = false
      session.station = null
      session.closeChest()
    } else if (command.type === 'return') {
      if (member.menu) this.returnPlayer(member)
    } else if (command.type === 'chest-close') {
      if (session.chest) this.closeChest(member)
    } else if (command.type === 'chest-move' || command.type === 'chest-fill') {
      if (member.menu) this.manageChest(member, command)
    } else if (member.menu && !session.creative && !session.chest) {
      if (command.type === 'move') session.inventory.move(command.from, command.to)
      else if (command.type === 'craft') {
        const recipe = recipes[command.recipe]
        const reason = recipe ? craftRecipe(session.inventory, recipe, command.amount, session.activeStation) : 'Unbekanntes Rezept.'
        if (reason) member.send({ type: 'notice', message: reason })
      }
      this.syncPlayer(member)
    }
  }

  administer(id: string, command: IslandAdminCommand, write: (record: RoomRecord) => void) {
    const member = this.members.get(id)
    if (!member) return
    const reply = (success: boolean, message: string) => member.send({ type: 'admin-result', success, message })
    if (!member.admin) return reply(false, 'Du hast keine Adminrechte für diese Insel.')
    if (command.type === 'player-creative') {
      if (this.mode === 'free') return reply(false, 'Diese Insel ist bereits im freien Bauen.')
      if (member.session.setTemporaryCreative(command.enabled)) {
        this.stop(member)
        member.interaction.reset()
      }
      return member.send({ type: 'admin-result', success: true, message: creativeStatus(command.enabled), creative: command.enabled })
    }
    try {
      if (command.type === 'island-reset') {
        this.resetIsland(command, write)
      } else {
        const record = this.snapshot()
        const detail = command.type === 'island-sky' ? 'Himmel übernommen.' :
          command.type === 'island-time' ? 'Tageszeit übernommen.' : 'Wetter übernommen.'
        if (command.type === 'island-time') record.time = command.time
        else if (command.type === 'island-weather') record.weatherOverride = command.weather
        else {
          record.skyOverride = command.sky
          record.time = timeForSky(record.time, command.sky)
        }
        write(record)
        this.time = record.time
        this.weather.setOverride(record.weatherOverride ?? null)
        this.weather.skyOverride = record.skyOverride ?? null
        this.dirty = false
        reply(true, detail)
      }
    } catch (error) {
      console.error(`Inselverwaltung für ${this.code} konnte nicht gespeichert werden.`, error)
      reply(false, 'Die Änderung konnte nicht gespeichert werden.')
    }
  }

  private resetIsland({ seed, biome, width, shape }: IslandLayout, write: (record: RoomRecord) => void) {
    const world = new World(this.code, seed, [], GENERATOR_VERSION, true, undefined, width, shape, biome)
    const island = new IslandSimulation(world)
    const weather = new IslandWeather(seed, world.terrain.biome)
    weather.setOverride(this.weather.override)
    weather.skyOverride = this.weather.skyOverride
    const positions = new Map([...this.positions.keys()].map(key => [key, dockArrival(world.dock.position)] as const))
    const next = Array.from(this.members.values(), (member, index) => {
      const before = member.session
      const session = new Session(this.code, this.name, seed, this.mode, undefined, island)
      session.character.restore(before.character.snapshot())
      session.bar.splice(0, session.bar.length, ...before.bar)
      session.select(before.savedSelection)
      const pose = dockArrival(world.dock.position, index)
      session.player.teleport(pose)
      if (member.positionKey) positions.set(member.positionKey, pose)
      return { member, session, pose }
    })
    const islandRevision = this.islandRevision + 1
    write({ ...this.snapshot(), seed, generator: GENERATOR_VERSION, width, shape, biome, islandRevision,
      deltas: [], chests: [], fires: [], positions: Object.fromEntries(positions) })
    this.island = island
    this.weather = weather
    this.islandRevision = islandRevision
    this.positions.clear()
    for (const [key, pose] of positions) this.positions.set(key, pose)
    this.waterChanges.clear()
    this.bindWorld()
    for (const { member, session, pose } of next) {
      member.session = session
      member.interaction = this.interaction(member)
      member.view.pose = pose
      member.view.motion = 'Idle'
      member.view.strike = member.progress = member.holdTime = 0
      member.progressTarget = null
      member.column = member.input = member.held = undefined
      member.menu = true
    }
    this.dirty = false
    for (const { member } of next) member.send(this.welcome(member, undefined, true))
  }

  tick(dt: number) {
    if (!this.size) return
    this.time = (this.time + dt) % DAY_LENGTH
    this.windTravel = advanceWind(this.windTravel, this.weatherTime, dt, this.weather)
    this.weatherTime += dt
    this.dirty = true
    for (const member of this.members.values()) {
      const [x, , z] = member.view.pose.position
      const column = `${chunkOf(x)},${chunkOf(z)}`
      if (column !== member.column) {
        this.loadNear(member.view.pose.position)
        member.column = column
      }
    }
    const { fireChanged } = this.island.advance(dt, cell => {
      for (const member of this.members.values()) if (bodyIntersects(member.view.pose.position, cell)) return true
      return false
    })
    if (fireChanged) this.syncFire()
    for (const member of this.members.values()) {
      if (member.session.stepHazards(dt)) {
        if (!member.session.offshore.health) {
          this.returnPlayer(member, member.session.inLava ? 'lava' : 'sea')
          continue
        }
        this.checkpoint(member, member.session.character.snapshot())
        member.send({ type: 'health', offshore: member.session.offshore.snapshot() })
      }
      member.holdTime -= dt
      const pending = member.input ?? (member.held && member.holdTime > 0 ? { ...member.held, place: false } : undefined)
      member.input = undefined
      if (pending?.target && bodyClear(member.view.pose.position, this.world.read)) {
        member.interaction.step(pending, dt, pending.target)
      } else member.interaction.step(QUIET, dt, null)
      this.sendProgress(member)
    }
    if (this.waterChanges.size) {
      this.broadcast({ type: 'water', changes: Array.from(this.waterChanges.values()) })
      this.waterChanges.clear()
    }
    this.broadcast({ type: 'state', time: this.time, weatherTime: this.weatherTime, weatherOverride: this.weather.override,
      skyOverride: this.weather.skyOverride,
      windTravel: this.windTravel,
      peers: [...this.members.values()].map(member => member.view) })
  }

  snapshot(): RoomRecord {
    return {
      code: this.code, island: this.name, seed: this.world.seed, generator: this.world.terrain.version, width: this.world.width,
      shape: this.world.terrain.shape,
      biome: this.world.terrain.biomeOverride,
      time: this.time, weatherTime: this.weatherTime, weatherOverride: this.weather.override, skyOverride: this.weather.skyOverride,
      islandRevision: this.islandRevision, owner: this.owner,
      windTravel: this.windTravel,
      deltas: Array.from(this.world.snapshot()), fires: this.fire.snapshot(),
      chests: this.world.chests.snapshot(),
      mode: this.mode, location: this.location, players: this.mode === 'collect' ? Object.fromEntries(this.players) : undefined,
      positions: this.positions.size ? Object.fromEntries(this.positions) : undefined,
    }
  }

  private stop(member: Member) {
    member.menu = true
    member.view.motion = 'Idle'
    member.input = member.held = undefined
    member.interaction.stopMining()
    this.sendProgress(member)
  }

  private returnPlayer(member: Member, cause?: 'sea' | 'lava') {
    const pose = this.spawn(member.session)
    this.stop(member)
    member.session.station = null
    member.session.closeChest()
    member.session.player.teleport(pose)
    member.view.pose = pose
    this.rememberPosition(member)
    if (cause) member.session.offshore.reset()
    member.send({ type: 'return', pose, cause })
    this.syncPlayer(member)
  }

  private sendProgress(member: Member) {
    const { progress, hit } = member.interaction
    const target = progress > 0 ? hit?.cell ?? null : null
    const slot = member.session.selected
    if (progress === member.progress && (!progress || (slot === member.progressSlot && target?.every(
      (coordinate, axis) => coordinate === member.progressTarget?.[axis],
    )))) return
    member.progress = progress
    member.progressTarget = target
    member.progressSlot = slot
    member.send({ type: 'mining', target, slot, progress })
  }

  private openChest(member: Member, cell: Vec3) {
    const occupied = [...this.members.values()].some(other => other !== member && other.session.chest &&
      sameCell(other.session.chest, cell))
    if (occupied) return member.send({ type: 'notice', message: 'Die Kiste wird gerade benutzt.' })
    member.session.station = null
    member.session.chest = cell
    this.stop(member)
    member.send({ type: 'chest', chest: member.session.chestView, open: true })
  }

  private closeChest(member: Member) {
    member.session.closeChest()
    member.send({ type: 'chest', chest: null })
  }

  private manageChest(member: Member, command: ChestCommand) {
    const { session } = member
    if (!session.activeChest) return this.closeChest(member)
    const changed = command.type === 'chest-move' ? session.moveChest(command.from, command.to)
      : session.fillChest(command.slot, command.id)
    const player = changed && this.mode === 'collect' ? member.session.character.snapshot() : undefined
    if (changed) {
      this.dirty = true
      if (player) this.checkpoint(member, player)
    } else {
      member.send({ type: 'notice', message: 'Der Stapel konnte nicht verschoben werden.' })
    }
    member.send({ type: 'chest', chest: session.chestView, player })
  }

  private syncPlayer(member: Member) {
    if (this.mode !== 'collect' || !member.account) return
    const player = member.session.character.snapshot()
    this.checkpoint(member, player)
    member.send({ type: 'player', player, station: member.session.activeStation ? member.session.station : null })
  }

  private checkpoint(member: Member, progress: PlayerProgress) {
    if (!member.account) return
    this.players.set(member.account, { ...progress, revision: ++member.revision })
    this.dirty = true
  }

  private rememberPosition({ positionKey, view: { pose } }: Member) {
    if (!positionKey) return
    const previous = this.positions.get(positionKey)
    if (previous?.yaw === pose.yaw && previous.pitch === pose.pitch &&
      previous.position.every((value, axis) => value === pose.position[axis])) return
    this.positions.set(positionKey, pose)
    this.dirty = true
  }

  trim() {
    const positions = [...this.members.values()].map(member => member.view.pose.position)
    for (const column of this.world.columns.values()) {
      if (positions.some(([x, , z]) => Math.max(Math.abs(chunkOf(x) - column.x), Math.abs(chunkOf(z) - column.z)) <= 2)) continue
      this.world.remove(column.x, column.z)
    }
  }

  private spawn(session: Session): Pose {
    const origin = startPose(this.world)
    this.loadNear(origin.position)
    for (const [x, z] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [2, -2], [-2, 2], [-2, -2]]) {
      const position: Vec3 = [x + .5, this.world.terrain.surface(x, z) + 1, z + .5]
      if (!bodyClear(position, this.world.read) || this.world.submerged(...position)) continue
      if ([...this.members.values()].some(member =>
        Math.hypot(member.view.pose.position[0] - position[0], member.view.pose.position[2] - position[2]) < .8)) continue
      return { ...origin, position }
    }
    return session.findReturn() ?? origin
  }

  private arrivalPose(session: Session, resume?: Pose): Pose {
    if (resume) {
      this.loadNear(resume.position)
      if (bodyClear(resume.position, this.world.read)) return resume
    }
    return this.spawn(session)
  }

  private spawnDock(): Pose {
    const dock = this.world.dock.position
    this.loadNear(dock)
    const [x, y, z] = dock
    for (const dz of [0, -1, 1]) {
      for (const dx of [0, 1, -1, 2, -2]) {
        const position: Vec3 = [x + dx, y, z + dz]
        if (![...this.members.values()].some(({ view }) =>
          Math.hypot(view.pose.position[0] - position[0], view.pose.position[1] - y, view.pose.position[2] - position[2]) < .8)) {
          return { position, yaw: 0, pitch: -.12 }
        }
      }
    }
    return { position: [...dock], yaw: 0, pitch: -.12 }
  }

  private loadNear([x, , z]: Vec3) {
    const min = chunkOf(this.world.min), max = chunkOf(this.world.max)
    for (let cz = Math.max(min, chunkOf(z) - 1); cz <= Math.min(max, chunkOf(z) + 1); cz++) {
      for (let cx = Math.max(min, chunkOf(x) - 1); cx <= Math.min(max, chunkOf(x) + 1); cx++) {
        const column = this.world.request(cx, cz)
        if (!column.data) this.world.acceptData(cx, cz, column.revision, this.world.terrain.generate(cx, cz))
      }
    }
  }

  private syncFire() {
    this.dirty = true
    this.broadcast({ type: 'fire', fires: this.fire.snapshot() })
    for (const member of this.members.values()) {
      if (member.session.chest && !member.session.activeChest) this.closeChest(member)
    }
  }

  private broadcast(message: ServerMessage) {
    for (const member of this.members.values()) member.send(message)
  }
}
