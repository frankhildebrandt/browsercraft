import { decodeAppearance } from '../src/characters/appearance'
import { outfitForBiome } from '../src/characters/outfits'
import type { IslandSimulation } from '../src/game/island-simulation'
import { planNpcs } from '../src/game/npcs/npc-census'
import type { NpcProfile } from '../src/game/npcs/npc-census'
import { NpcConversation } from '../src/game/npcs/npc-dialogue'
import type { DialogueContext } from '../src/game/npcs/npc-dialogue'
import { findStand } from '../src/game/npcs/npc-ground'
import { npcRoles, npcTitle } from '../src/game/npcs/npc-roles'
import { npcSettlements } from '../src/game/npcs/npc-sites'
import { NpcWalker } from '../src/game/npcs/npc-walker'
import { npcPose } from '../src/game/npcs/npc-wire'
import { startledLines } from '../src/game/npcs/npc-lines'
import type { NpcCard, NpcPose } from '../src/game/npcs/npc-wire'
import type { ServerMessage, Trade } from '../src/multiplayer/protocol'
import type { Vec3 } from '../src/world/grid'
import { DAY_LENGTH } from '../src/world/night-sky'
import { hashAt, seedHash } from '../src/world/noise'
import { NPC_LEAVE_RANGE, NpcAudience } from './npc-audience'
import type { PresentNpc } from './npc-audience'
import { NpcMarket } from './npc-market'
import type { NpcCustomer } from './npc-market'

/** A connected player as the NPCs perceive it. */
export interface NpcListener {
  readonly id: string
  readonly name: string
  readonly position: Vec3
  /** Whether the player's character is hungry, which NPCs remark on. */
  readonly hungry: boolean
  /** The player's side of a trade; absent while building freely, when traders only talk. */
  readonly customer?: NpcCustomer
  send(message: ServerMessage): void
}

/** Loads the generated columns between two corners so NPC homes can be found and walked. */
export type ColumnLoader = (min: Vec3, max: Vec3) => void

const THINK_STEP = .1
const WAKE_RANGE = NPC_LEAVE_RANGE
const ATTENTION_RANGE = 4
const TALK_RANGE = 5
const TALK_COOLDOWN = .8
const LISTENING_SECONDS = 5
/** How long a trader keeps still for a player at its stall after the last trade. */
const TRADING_SECONDS = 30
const PLACE_RETRY = 5
const SEARCH_MARGIN = 6
const TOO_FAR = 'Geh näher heran, um zu sprechen.'
const FREE_TRADE = 'Im Freibau brauchst du keinen Handel.'

interface Resident {
  readonly profile: NpcProfile
  readonly card: NpcCard
  walker?: NpcWalker
  pose?: NpcPose
  awake: boolean
  retry: number
  /** Set by a blast nearby until the NPC has told the next player about it. */
  startled?: boolean
  listener?: { readonly position: Vec3; readonly until: number }
}

const horizontal = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2])

/**
 * The NPCs of one island room: they wake when a player comes near, find their home stand once its columns are
 * loaded, walk at ten steps per second and send each player the poses of the NPCs in view whenever they change.
 */
export class RoomNpcs {
  private planned?: Resident[]
  private readonly audience = new NpcAudience()
  private readonly conversations = new Map<string, NpcConversation>()
  private readonly talkReady = new Map<string, number>()
  private readonly market: NpcMarket
  private elapsed = 0
  private clock = 0

  constructor(private readonly island: IslandSimulation, private readonly islandName: string, private readonly load: ColumnLoader) {
    this.market = new NpcMarket(island.world.seed, island.world.terrain.biome)
  }

  /** Planned lazily, after the island's routes and prefabs have been prepared for arrivals. */
  private get residents(): Resident[] {
    return this.planned ??= this.plan()
  }

  private plan(): Resident[] {
    const { world } = this.island
    return planNpcs(world.seed, world.terrain.biome, npcSettlements(world.terrain)).map(profile => ({
      profile, card: { id: profile.id, name: profile.name, role: profile.role, avatar: profile.avatar }, awake: false, retry: 0,
    }))
  }

  /** Feet positions of every placed NPC, for keeping players from building into them. */
  get bodies(): Vec3[] {
    return this.residents.flatMap(({ walker }) => walker ? [walker.position] : [])
  }

  /** Homes of NPCs near players, whose columns must stay loaded. */
  get activeHomes(): Vec3[] {
    return this.residents.flatMap(({ walker, awake }) => walker && awake ? [walker.home] : [])
  }

  forget(listener: string) {
    this.audience.forget(listener)
    this.talkReady.delete(listener)
    for (const key of this.conversations.keys()) if (key.startsWith(`${listener}:`)) this.conversations.delete(key)
  }

  /** Advance the NPCs by `dt` seconds and send every listener the changes in its view. */
  step(dt: number, listeners: readonly NpcListener[]) {
    this.clock += dt
    this.elapsed += dt
    if (this.elapsed < THINK_STEP) return
    const step = this.elapsed
    this.elapsed = 0
    const night = this.island.moment.time >= DAY_LENGTH / 2
    this.market.observe(this.island.moment.time)
    for (const resident of this.residents) this.think(resident, step, listeners, night)
    const present = this.residents.flatMap(({ card, pose }): PresentNpc[] => pose ? [{ card, pose }] : [])
    for (const listener of listeners) {
      const update = this.audience.update(listener.id, listener.position, present)
      if (update) listener.send(update)
    }
  }

  private think(resident: Resident, dt: number, listeners: readonly NpcListener[], night: boolean) {
    const center = resident.walker?.position ?? resident.profile.anchor
    resident.awake = listeners.some(({ position }) => horizontal(position, center) <= WAKE_RANGE)
    if (!resident.awake) return
    resident.walker ??= this.settle(resident)
    const { walker } = resident
    if (!walker) return
    const obstacles = [...listeners.map(({ position }) => position), ...this.bodies.filter(body => body !== walker.position)]
    walker.step(dt, { read: this.island.world.read, night, obstacles, attention: this.attention(resident, walker, listeners) })
    resident.pose = npcPose(resident.profile.id, walker.position, walker.yaw, walker.motion)
  }

  /** Find the home stand around the anchor once its columns are loaded; retried while none is free. */
  private settle(resident: Resident): NpcWalker | undefined {
    if (this.clock < resident.retry) return
    resident.retry = this.clock + PLACE_RETRY
    const { profile } = resident
    const { radius } = npcRoles[profile.role]
    const [x, y, z] = profile.anchor
    const reach = radius + SEARCH_MARGIN
    this.load([x - reach, y, z - reach], [x + reach, y, z + reach])
    const home = findStand(this.island.world.read, profile.anchor)
    if (!home) return
    const seed = seedHash(`${this.island.world.seed}:npc:${profile.id}`)
    return new NpcWalker(home, radius, seed, hashAt(profile.id, 1, 0, seed) * Math.PI * 2)
  }

  /** The player the NPC turns to: whoever just talked to it, else the nearest player close by. */
  private attention({ listener }: Resident, walker: NpcWalker, listeners: readonly NpcListener[]): Vec3 | undefined {
    if (listener && listener.until > this.clock) return listener.position
    let nearest: Vec3 | undefined
    for (const { position } of listeners) {
      const distance = horizontal(position, walker.position)
      if (distance <= ATTENTION_RANGE && Math.abs(position[1] - walker.position[1]) < 3 &&
        (!nearest || distance < horizontal(nearest, walker.position))) nearest = position
    }
    return nearest
  }

  /**
   * Answer a player who talks to the NPC `id` with a line of dialogue; a trader also opens its stall to a player in
   * collect mode. Unknown or unseen NPCs are ignored, distant ones refused.
   */
  talk(listener: NpcListener, id: number) {
    if (this.clock < (this.talkReady.get(listener.id) ?? 0)) return
    const resident = this.approach(listener, id)
    if (!resident) return
    this.talkReady.set(listener.id, this.clock + TALK_COOLDOWN)
    listener.send(this.answer(resident, listener))
    const stall = this.market.stall(resident.profile)
    const customer = stall && listener.customer
    if (customer) listener.send(this.market.offers(stall, customer, { open: true }))
    this.listen(resident, listener, customer ? TRADING_SECONDS : LISTENING_SECONDS)
  }

  /** Let a player trade with the NPC `id`: it must be a trader in reach and the player must not build freely. */
  trade(listener: NpcListener, { npc, side, item, count }: Trade) {
    const resident = this.approach(listener, npc)
    if (!resident) return
    const stall = this.market.stall(resident.profile)
    if (!stall) return listener.send({ type: 'notice', message: `${resident.profile.name} handelt nicht.` })
    if (!listener.customer) return listener.send({ type: 'notice', message: FREE_TRADE })
    this.listen(resident, listener, TRADING_SECONDS)
    listener.send(this.market.trade(stall, { side, item, count }, listener.customer))
  }

  /** The NPC `id` if the listener sees it close enough to talk; a distant one is refused with a notice. */
  private approach(listener: NpcListener, id: number): Resident | undefined {
    const resident = this.residents[id]
    const walker = resident?.walker
    if (!walker || !this.audience.sees(listener.id, id)) return
    const [x, y, z] = listener.position
    if (Math.hypot(x - walker.position[0], y - walker.position[1], z - walker.position[2]) <= TALK_RANGE) return resident
    listener.send({ type: 'notice', message: TOO_FAR })
  }

  /** Keep the NPC standing and facing the listener for `seconds`. */
  private listen(resident: Resident, listener: NpcListener, seconds: number) {
    resident.listener = { position: listener.position, until: this.clock + seconds }
  }

  /** Send the NPCs within `reach` of a blast at `center` straight home, startled, without harming them. */
  startle(center: Vec3, reach: number) {
    for (const resident of this.residents) {
      const { walker } = resident
      if (!walker) continue
      const [x, y, z] = walker.position
      if (Math.hypot(x - center[0], y - center[1], z - center[2]) > reach) continue
      walker.returnHome(this.island.world.read)
      resident.startled = true
    }
  }

  /** The reply of an NPC to a player talking to it: a remark on a recent blast, else a line fitting the moment. */
  private answer(resident: Resident, listener: NpcListener): ServerMessage {
    if (resident.startled) {
      resident.startled = false
      const line = startledLines[Math.floor(hashAt(resident.profile.id, this.clock, 0, 4721) * startledLines.length)]
      return { type: 'npc-line', npc: resident.profile.id, text: line }
    }
    const key = `${listener.id}:${resident.profile.id}`
    let conversation = this.conversations.get(key)
    if (!conversation) this.conversations.set(key, conversation = new NpcConversation(seedHash(key)))
    return { type: 'npc-line', npc: resident.profile.id, text: conversation.next(this.context(resident, listener)).text }
  }

  private context({ profile }: Resident, listener: NpcListener): DialogueContext {
    const { world, weather, moment } = this.island
    const presentation = decodeAppearance(profile.avatar)?.features.presentation ?? 0
    return {
      npc: profile.id, role: profile.role, name: profile.name, title: npcTitle(profile.role, presentation), island: this.islandName,
      climate: outfitForBiome(world.terrain.biome), weather: weather.sample(moment.weatherTime, moment.time), time: moment.time,
      hungry: listener.hungry, player: listener.name, freeBuild: !listener.customer,
    }
  }
}
