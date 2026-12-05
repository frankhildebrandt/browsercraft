import type { IslandSimulation } from '../src/game/island-simulation'
import { biomeLore } from '../src/game/npcs/lore/biomes'
import { planNpcs } from '../src/game/npcs/npc-census'
import type { NpcProfile } from '../src/game/npcs/npc-census'
import { settleNpc } from '../src/game/npcs/npc-home'
import type { ColumnLoader } from '../src/game/npcs/npc-home'
import { npcSettlements } from '../src/game/npcs/npc-sites'
import type { NpcWalker } from '../src/game/npcs/npc-walker'
import { npcPose } from '../src/game/npcs/npc-wire'
import type { NpcCard, NpcPose } from '../src/game/npcs/npc-wire'
import { lorePlaces, planQuests, questPlaces } from '../src/game/quests/quest-board'
import type { DialogueOption, NpcAsk, QuestCommand, ServerMessage, Trade } from '../src/multiplayer/protocol'
import type { Vec3 } from '../src/world/grid'
import { DAY_LENGTH } from '../src/world/night-sky'
import { NPC_LEAVE_RANGE, NpcAudience } from './npc-audience'
import type { PresentNpc } from './npc-audience'
import { NpcChatter } from './npc-chatter'
import { NpcMarket } from './npc-market'
import type { NpcCustomer } from './npc-market'
import { QuestDesk } from './npc-quests'
import type { MobKind } from '../src/game/combat/bestiary'
import type { Wildlife } from '../src/game/combat/mob-camps'
import type { NpcQuester } from './npc-quests'

/** A connected player as the NPCs perceive it. */
export interface NpcListener {
  readonly id: string
  readonly name: string
  readonly position: Vec3
  /** Whether the player's character is hungry, which NPCs remark on. */
  readonly hungry: boolean
  /** The player's side of a trade; absent while building freely, when traders only talk. */
  readonly customer?: NpcCustomer
  /** The player's quest log and backpack; absent while building freely, when NPCs hand out no quests. */
  readonly quester?: NpcQuester
  send(message: ServerMessage): void
}

export type { ColumnLoader }

const THINK_STEP = .1
const WAKE_RANGE = NPC_LEAVE_RANGE
const ATTENTION_RANGE = 4
const TALK_RANGE = 5
const TALK_COOLDOWN = .8
/** How long an NPC keeps still for a player in a dialogue or at its stall after the last word. */
const LISTENING_SECONDS = 30
const PLACE_RETRY = 5
const TOO_FAR = 'Geh näher heran, um zu sprechen.'
const FREE_TRADE = 'Im Freibau brauchst du keinen Handel.'
const CHAT: DialogueOption = { kind: 'chat' }
const TRADE: DialogueOption = { kind: 'trade' }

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
  private desk?: QuestDesk
  private readonly audience = new NpcAudience()
  private readonly chatter: NpcChatter
  private readonly talkReady = new Map<string, number>()
  private readonly market: NpcMarket
  private elapsed = 0
  private clock = 0

  constructor(private readonly island: IslandSimulation, islandName: string, private readonly load: ColumnLoader,
    private readonly wildlife?: (x: number, z: number) => Wildlife) {
    this.market = new NpcMarket(island.world.seed, island.world.terrain.biome)
    this.chatter = new NpcChatter(island, islandName)
  }

  /** Planned lazily, after the island's routes and prefabs have been prepared for arrivals. */
  private get residents(): Resident[] {
    return this.planned ??= this.plan()
  }

  /** The quests the residents hand out, planned with them. */
  private get quests(): QuestDesk {
    return this.desk ??= this.planDesk()
  }

  private plan(): Resident[] {
    const { world } = this.island
    return planNpcs(world.seed, world.terrain.biome, npcSettlements(world.terrain)).map(profile => ({
      profile, card: { id: profile.id, name: profile.name, role: profile.role, avatar: profile.avatar }, awake: false, retry: 0,
    }))
  }

  private planDesk() {
    const { world } = this.island
    const profiles = this.residents.map(({ profile }) => profile)
    const { wildlife } = this
    const quests = planQuests(world.seed, world.terrain.biome, profiles, questPlaces(world.terrain), lorePlaces(world.terrain),
      wildlife && (({ anchor: [x, , z] }) => wildlife(x, z)))
    return new QuestDesk(quests, npc => profiles[npc]?.name ?? 'jemandem')
  }

  /** The quest tracker of a player who arrives, empty while building freely. */
  tracker(quester: NpcQuester) {
    return this.quests.tracker(quester)
  }

  /** Count a mob of species `kind` the listener defeated towards its hunts. */
  slain(listener: NpcListener, kind: MobKind) {
    if (listener.quester) for (const message of this.quests.slain(kind, listener.quester)) listener.send(message)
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
    this.chatter.forget(listener)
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
      if (listener.quester) for (const message of this.quests.explore(listener.position, listener.quester)) listener.send(message)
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
    resident.pose = npcPose(resident.profile.id, walker.position, walker.yaw, walker.motion, walker.chore)
  }

  /** Find the home stand around the anchor once its columns are loaded; retried while none is free. */
  private settle(resident: Resident): NpcWalker | undefined {
    if (this.clock < resident.retry) return
    resident.retry = this.clock + PLACE_RETRY
    const { world } = this.island
    return settleNpc(resident.profile, world.seed, world.read, this.load)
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
   * Open a dialogue with a player who talks to the NPC `id`: a greeting, or the answer to an errand the player brings,
   * with the NPC's quests, its stall and more small talk to choose from. Unknown or unseen NPCs are ignored, distant
   * ones refused.
   */
  talk(listener: NpcListener, id: number) {
    if (this.clock < (this.talkReady.get(listener.id) ?? 0)) return
    const resident = this.approach(listener, id)
    if (!resident) return
    this.talkReady.set(listener.id, this.clock + TALK_COOLDOWN)
    const errand = listener.quester && this.quests.deliverErrands(id, listener.quester)
    if (errand) listener.send(this.quests.tracker(listener.quester!))
    this.converse(resident, listener, errand ?? this.line(resident, listener))
  }

  /** Answer a player in a dialogue who asks the NPC for more small talk or for its stall. */
  ask(listener: NpcListener, request: NpcAsk) {
    const { npc, topic } = request
    const resident = this.approach(listener, npc)
    if (!resident) return
    if (topic === 'book') {
      const { title, pages } = biomeLore[this.island.world.terrain.biome].book
      const page = pages[request.page]
      if (page === undefined) return
      this.listen(resident, listener)
      const options: DialogueOption[] = []
      if (request.page > 0) options.push({ kind: 'book', title: 'Zurückblättern', page: request.page - 1 })
      if (request.page + 1 < pages.length) options.unshift({ kind: 'book', title: 'Weiterblättern', page: request.page + 1 })
      options.push(CHAT)
      listener.send({ type: 'npc-dialogue', npc, text: `${title} · ${request.page + 1}/${pages.length}\n\n${page}`, options })
      return
    }
    if (topic === 'chat') return this.converse(resident, listener, this.line(resident, listener))
    const stall = this.market.stall(resident.profile)
    if (!stall) return listener.send({ type: 'notice', message: `${resident.profile.name} handelt nicht.` })
    if (!listener.customer) return listener.send({ type: 'notice', message: FREE_TRADE })
    this.listen(resident, listener)
    listener.send(this.market.offers(stall, listener.customer, { open: true }))
  }

  /** Let a player in a dialogue look at, take on, hand in or give up a quest of the NPC. */
  quest(listener: NpcListener, command: QuestCommand) {
    const resident = this.approach(listener, command.npc)
    if (!resident || !listener.quester) return
    this.listen(resident, listener)
    for (const message of this.quests.act(command, listener.quester)) listener.send(message)
  }

  /** Let a player trade with the NPC `id`: it must be a trader in reach and the player must not build freely. */
  trade(listener: NpcListener, { npc, side, item, count }: Trade) {
    const resident = this.approach(listener, npc)
    if (!resident) return
    const stall = this.market.stall(resident.profile)
    if (!stall) return listener.send({ type: 'notice', message: `${resident.profile.name} handelt nicht.` })
    if (!listener.customer) return listener.send({ type: 'notice', message: FREE_TRADE })
    this.listen(resident, listener)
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

  /** Keep the NPC standing and facing the listener for a while. */
  private listen(resident: Resident, listener: NpcListener) {
    resident.listener = { position: listener.position, until: this.clock + LISTENING_SECONDS }
  }

  /** Say `text` to the listener and offer the NPC's quests, its stall to a customer and more small talk. */
  private converse(resident: Resident, listener: NpcListener, text: string) {
    const { profile } = resident
    const quests = listener.quester ? this.quests.options(profile.id, listener.quester) : []
    const trade = listener.customer && this.market.stall(profile) ? [TRADE] : []
    this.listen(resident, listener)
    listener.send({ type: 'npc-dialogue', npc: profile.id, text, options: [...quests, ...trade, CHAT,
      { kind: 'book', title: `„${biomeLore[this.island.world.terrain.biome].book.title}“ lesen`, page: 0 }] })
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

  /** The next line of small talk of the NPC for the listener; a startled NPC talks about the blast first. */
  private line(resident: Resident, listener: NpcListener) {
    const startled = resident.startled ?? false
    resident.startled = false
    const partner = { id: listener.id, name: listener.name, hungry: listener.hungry, freeBuild: !listener.customer }
    return this.chatter.line(resident.profile, partner, { startled, chore: resident.walker?.chore }, this.clock)
  }
}
