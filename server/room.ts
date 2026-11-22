import { Fires } from '../src/game/fire'
import { craftRecipe, recipes } from '../src/game/crafting'
import { Inventory } from '../src/game/inventory'
import { InteractionSystem } from '../src/game/interaction'
import { bodyClear, bodyIntersects } from '../src/game/player'
import type { Pose } from '../src/game/player'
import { Session, startPose } from '../src/game/session'
import type { Mode } from '../src/game/session'
import type { Command, FlowChange, Input, Peer, PlayerProgress, Profile, RoomRecord, ServerMessage, Welcome } from '../src/multiplayer/protocol'
import { ROOM_SIZE } from '../src/multiplayer/protocol'
import { DOCK_POSITION, atDock } from '../src/world/dock'
import { MAX, MIN, cellIndex, chunkOf } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { World } from '../src/world/world'
import { islandName } from './island-name'

interface Member {
  view: Peer
  send: (message: ServerMessage) => void
  session: Session
  interaction: InteractionSystem
  input?: Input
  column?: string
  account?: string
  menu: boolean
  held?: Input
  holdTime: number
  progress: number
  progressTarget: Vec3 | null
  progressSlot: number
}

const QUIET = { mine: false, place: false, force: false }
const CYCLE = 480

export class Room {
  private readonly members = new Map<string, Member>()
  private readonly world: World
  private readonly fire: Fires
  private readonly waterChanges = new Map<number, FlowChange>()
  private time: number
  readonly code: string
  readonly name: string
  readonly mode: Mode
  private readonly players: Map<string, PlayerProgress>
  dirty = true

  constructor(record: RoomRecord) {
    this.code = record.code
    this.name = islandName(record)
    this.mode = record.mode ?? 'free'
    this.players = new Map(Object.entries(record.players ?? {}))
    this.time = record.time
    this.world = new World(record.code, record.seed, Uint32Array.from(record.deltas), record.generator)
    this.fire = new Fires(this.world, record.fires)
    this.world.onFlow = (x, y, z, level) => {
      this.dirty = true
      this.waterChanges.set(cellIndex(x, y, z), [x, y, z, level])
    }
    this.world.onEdit = (x, y, z, block, falling) => {
      this.dirty = true
      this.waterChanges.delete(cellIndex(x, y, z))
      this.broadcast({ type: 'block', cell: [x, y, z], block, falling })
      for (const member of this.members.values()) {
        const bench = member.session.bench
        if (bench && bench[0] === x && bench[1] === y && bench[2] === z && !member.session.hasBench) {
          member.session.bench = null
          this.syncPlayer(member)
        }
      }
    }
  }

  get size() { return this.members.size }

  join(id: string, profile: Profile, send: Member['send'], account?: string, landing = false): Welcome {
    if (this.size >= ROOM_SIZE) throw new Error('Dieser Raum ist voll.')
    if (this.mode === 'collect' && !account) throw new Error('Lade die Seite neu, um dem Survival-Raum beizutreten.')
    if (account && [...this.members.values()].some(member => member.account === account)) {
      throw new Error('Dieser Spieler ist bereits im Raum.')
    }
    const session = new Session(this.code, this.name, this.world.seed, this.mode, undefined, { world: this.world, fire: this.fire })
    const saved = account ? this.players.get(account) : undefined
    if (saved) {
      session.inventory.slots = new Inventory(saved.inventory).slots
      Object.assign(session.offshore, saved.offshore)
    }
    const pose = landing ? this.spawnDock() : this.spawn(session)
    session.player.teleport(pose)
    const view: Peer = { ...profile, id, pose, motion: 'Idle', strike: 0 }
    const interaction = new InteractionSystem(session, {
      notice: message => send({ type: 'notice', message }),
      changed: () => {
        view.strike++
        this.syncFire()
        this.syncPlayer(member)
      },
      fireChanged: () => {
        view.strike++
        this.syncFire()
      },
      useBench: cell => {
        session.bench = cell
        this.stop(member)
        send({ type: 'bench', cell })
      },
      occupied: cell => [...this.members.values()].some(member =>
        member.view.id !== id && bodyIntersects(member.view.pose.position, cell)),
    })
    const member: Member = { view, send, session, interaction, account, menu: landing, holdTime: 0,
      progress: 0, progressTarget: null, progressSlot: 0 }
    this.members.set(id, member)
    return { type: 'welcome', id, pose, code: this.code, mode: this.mode, seed: this.world.seed, island: this.name,
      generator: this.world.terrain.version, time: this.time, deltas: Array.from(this.world.snapshot()),
      fires: this.fire.snapshot(), player: this.mode === 'collect' ? this.playerProgress(member) : undefined }
  }

  leave(id: string) {
    return this.members.delete(id)
  }

  departure(id: string): Profile {
    const member = this.members.get(id)
    if (!member || !atDock(member.view.pose.position)) throw new Error('Du kannst nur am Anleger ablegen.')
    const { name, avatar } = member.view
    return { name, avatar }
  }

  input(id: string, input: Input) {
    const member = this.members.get(id)
    if (!member || member.menu) return
    if (this.mode === 'collect') {
      if (input.slot === undefined || input.motion === 'Fly') return
      member.session.select(input.slot)
      member.held = input.held && input.mine ? input : undefined
      member.holdTime = .18
    } else if (!member.session.assign(0, input.item)) return
    const pending = member.input
    member.view.pose = input.pose
    member.view.motion = input.motion
    member.session.player.pose = input.pose
    if (input.mine || input.place) member.input = input
    else if (pending && (pending.item !== input.item || pending.slot !== input.slot ||
      (this.mode === 'collect' && !input.held && pending.held) ||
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
      session.bench = null
    } else if (command.type === 'return') {
      if (member.menu) this.returnPlayer(member, false)
    } else if (member.menu && this.mode === 'collect') {
      if (command.type === 'move') session.inventory.move(command.from, command.to)
      else if (command.type === 'craft') {
        const recipe = recipes[command.recipe]
        const reason = recipe ? craftRecipe(session.inventory, recipe, command.amount, session.hasBench) : 'Unbekanntes Rezept.'
        if (reason) member.send({ type: 'notice', message: reason })
      }
      this.syncPlayer(member)
    }
  }

  tick(dt: number) {
    if (!this.size) return
    this.time = (this.time + dt) % CYCLE
    for (const member of this.members.values()) {
      const [x, , z] = member.view.pose.position
      const column = `${chunkOf(x)},${chunkOf(z)}`
      if (column !== member.column) {
        this.loadNear(member.view.pose.position)
        member.column = column
      }
    }
    let fireMoved = false
    this.world.gravity.advance(dt, cell => [...this.members.values()].some(member =>
      bodyIntersects(member.view.pose.position, cell)), (from, to) => {
      fireMoved = this.fire.relocate(from, to) || fireMoved
    })
    this.world.water.advance(dt)
    if (this.fire.advance(dt) || fireMoved) this.syncFire()
    for (const member of this.members.values()) {
      if (member.session.stepOffshore(dt)) {
        if (!member.session.offshore.health) {
          this.returnPlayer(member, true)
          continue
        }
        if (member.account) {
          this.dirty = true
          this.players.set(member.account, this.playerProgress(member))
        }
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
    this.broadcast({ type: 'state', time: this.time, peers: [...this.members.values()].map(member => member.view) })
  }

  snapshot(): RoomRecord {
    return {
      code: this.code, island: this.name, seed: this.world.seed, generator: this.world.terrain.version, time: this.time,
      deltas: Array.from(this.world.snapshot()), fires: this.fire.snapshot(),
      mode: this.mode, players: this.mode === 'collect' ? Object.fromEntries(this.players) : undefined,
    }
  }

  private stop(member: Member) {
    member.menu = true
    member.view.motion = 'Idle'
    member.input = member.held = undefined
    member.interaction.stopMining()
    this.sendProgress(member)
  }

  private returnPlayer(member: Member, drowned: boolean) {
    const pose = this.spawn(member.session)
    this.stop(member)
    member.session.bench = null
    member.session.player.teleport(pose)
    member.view.pose = pose
    if (drowned) member.session.offshore.reset()
    member.send({ type: 'return', pose, drowned })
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

  private playerProgress(member: Member): PlayerProgress {
    return { inventory: member.session.inventory.snapshot(), offshore: member.session.offshore.snapshot() }
  }

  private syncPlayer(member: Member) {
    if (!member.account) return
    const player = this.playerProgress(member)
    this.players.set(member.account, player)
    this.dirty = true
    member.send({ type: 'player', player, bench: member.session.hasBench ? member.session.bench : null })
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

  private spawnDock(): Pose {
    this.loadNear(DOCK_POSITION)
    const [x, y, z] = DOCK_POSITION
    for (const dz of [0, -1, 1]) {
      for (const dx of [0, 1, -1, 2, -2]) {
        const position: Vec3 = [x + dx, y, z + dz]
        if (![...this.members.values()].some(({ view }) =>
          Math.hypot(view.pose.position[0] - position[0], view.pose.position[1] - y, view.pose.position[2] - position[2]) < .8)) {
          return { position, yaw: 0, pitch: -.12 }
        }
      }
    }
    return { position: [...DOCK_POSITION], yaw: 0, pitch: -.12 }
  }

  private loadNear([x, , z]: Vec3) {
    for (let cz = Math.max(chunkOf(MIN), chunkOf(z) - 1); cz <= Math.min(chunkOf(MAX), chunkOf(z) + 1); cz++) {
      for (let cx = Math.max(chunkOf(MIN), chunkOf(x) - 1); cx <= Math.min(chunkOf(MAX), chunkOf(x) + 1); cx++) {
        const column = this.world.request(cx, cz)
        if (!column.data) this.world.acceptData(cx, cz, column.revision, this.world.terrain.generate(cx, cz))
      }
    }
  }

  private syncFire() {
    this.dirty = true
    this.broadcast({ type: 'fire', fires: this.fire.snapshot() })
  }

  private broadcast(message: ServerMessage) {
    for (const member of this.members.values()) member.send(message)
  }
}
