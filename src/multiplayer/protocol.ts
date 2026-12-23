import type { CablewayAction, CablewayRide, TransitRide } from '../world/cableway/service'
import type { MetroAction, MetroNetwork, MetroRide } from '../world/metro/network'
import { validAvatar } from '../characters/appearance'
import type { Avatar } from '../characters/appearance'
import { Block } from '../world/block-ids'
import type { BlockChange } from '../world/block-change'
import { isCreativeItem, itemInfo } from '../items/catalog'
import { recipes } from '../game/crafting'
import { HEIGHT, MAX_ISLAND_WIDTH, MIN_Y, inBounds } from '../world/grid'
import type { Vec3 } from '../world/grid'
import type { FireRecord } from '../game/fire'
import type { FurnaceRecord } from '../game/furnace-heat'
import { CHEST_SIZE, TRANSFER_SLOTS } from '../game/chest-storage'
import type { ChestRecord, ChestView } from '../game/chest-storage'
import type { Pose } from '../game/player'
import { REST_KINDS, type Rest } from '../game/rest'
import type { GliderPose } from '../game/glider'
import { isHandTorch } from '../game/hand-torch'
import { HOTBAR_SIZE, INVENTORY_SIZE, STACK_LIMIT } from '../game/inventory'
import type { PlayerProgress } from '../game/player-character'
import type { Hazard, OffshoreState } from '../game/offshore'
import type { Mode } from '../game/session'
import { validCourse, validIslandName } from '../world/sea-chart'
import type { IslandLocation } from '../world/sea-chart'
import type { PatternId, WindTravel } from '../world/weather'
import { isIslandAdminCommand, validIslandAdmin, validIslandRevision } from '../world/island-admin'
import type { IslandAdminCommand } from '../world/island-admin'
import type { IslandWidth } from '../world/island-size'
import type { IslandOutline } from '../world/island-outlines'
import type { SkyPreset } from '../world/night-sky'
import type { EffectId } from '../world/island-effects'
import type { WorldBiome } from '../world/biomes'
import type { AchievementData, AchievementView, Unlock } from '../game/achievements/journal'
import type { QuestState, QuestView } from '../game/quests/quest-types'
import { MAX_NPCS } from '../game/npcs/npc-census'
import type { NpcCard, NpcPose } from '../game/npcs/npc-wire'
import type { UnicornSample } from '../game/unicorn-snapshots'
import type { TradeDeal, TradeSide } from '../game/trade/trade-deal'
import type { TradeOffers } from '../game/trade/trade-offers'
import type { TntFuse } from '../game/tnt/explosives'
import type { BlastCell } from '../game/tnt/blast'
import { ABILITY_SLOTS, CLASS_IDS } from '../game/combat/classes'
import type { ClassId } from '../game/combat/classes'
import type { AllyCard } from '../game/combat/ally-wire'
import { MAX_MOB_ID } from '../game/combat/combat-wire'
import type { CombatEvent, CombatState, MobCard, MobPose } from '../game/combat/combat-wire'

export { AVATARS } from '../characters/appearance'
export type { Avatar } from '../characters/appearance'
export { ISLAND_NAME_LIMIT, validIslandName } from '../world/sea-chart'
export type { ChartIsland, ChartNetwork, Destination, FlightDestination, Island, SeaChart, TravelDestination } from '../world/sea-chart'

export const MOTIONS = ['Idle', 'Walk', 'Run', 'Jump', 'Swim', 'Fly'] as const
export type Motion = typeof MOTIONS[number]
export const ROOM_SIZE = 8
export { PROTOCOL } from './version'

export interface Actions { mine: boolean; place: boolean; force: boolean; interact?: boolean }
export interface Input extends Actions {
  type: 'input'
  pose: Pose
  item: number
  motion: Motion
  glide?: GliderPose
  /** Still sitting or lying where the server settled the figure. */
  rest?: Rest
  offhandTorch?: number
  target: Vec3 | null
  slot?: number
  held?: boolean
  /** Holding the use action with food selected, which the server turns into a meal. */
  eat?: boolean
  movementRevision?: number
}

export interface Profile { name: string; avatar: Avatar }
export type Connect = Profile & { key?: string; protocol?: number; account?: 'watchyt' } &
  ({ type: 'enter' } | { type: 'host'; seed: string; mode?: Mode; island?: string } |
    { type: 'join'; code: string; legacyKey?: string; resume?: Pose; islandRevision?: number })
export type Launch = { type: 'launch'; code?: string }
/** `liner` asks for a passage aboard the ocean liner from her wheelhouse instead of the rowing boat at the dock. */
export type Sail = ({ type: 'sail'; code: string; legacyKey?: string } | { type: 'explore'; course: number }) & { liner?: true }
export type ChestCommand = { type: 'chest-move'; from: number; to: number } |
  { type: 'chest-fill'; slot: number; id: number | null }
export type Command =
  { type: 'stop' | 'resume' | 'return' | 'chest-close' | 'sort' | 'furnace-light' } |
  { type: 'move'; from: number; to: number } |
  { type: 'craft'; recipe: number; amount: number } | ChestCommand | MetroAction | CablewayAction | Talk | NpcAsk | QuestCommand | Trade |
  CombatCommand
/**
 * What a player does in a fight: choose a class, select the mob `mob` as target and start or stop the basic attack,
 * or use the ability on button `slot`, on a mob named with it or on the friendly player `ally`.
 */
export type CombatCommand =
  { type: 'combat-class'; class: ClassId } |
  { type: 'combat-target'; mob: number | null; attack?: boolean } |
  { type: 'combat-use'; slot: number; mob?: number; ally?: string }
/** Speak to the NPC the player aims at; the server checks the distance and answers with an `npc-dialogue`. */
export type Talk = { type: 'talk'; npc: number }
/** Ask the NPC of a dialogue for more small talk or for its stall; answered with an `npc-dialogue` or an `npc-trade`. */
export type NpcAsk = { type: 'npc-ask'; npc: number } & ({ topic: 'chat' | 'trade' } | { topic: 'book'; page: number })
export type QuestAction = 'view' | 'accept' | 'complete' | 'abandon'
/** Look at, take on, hand in or give up the quest `quest` of the NPC `npc`; answered with an `npc-quest` or `npc-dialogue`. */
export type QuestCommand = { type: 'quest'; npc: number; quest: string; action: QuestAction }
/** Buy `count` of `item` from the trader `npc` or sell them to it; answered with an `npc-trade` or a `notice`. */
export type Trade = { type: 'trade'; npc: number; item: number; side: TradeSide; count: number }
export type AppearanceChange = { type: 'appearance'; avatar: Avatar }
export type Ping = { type: 'ping'; id: number }
export type ClientMessage = Connect | AppearanceChange | Ping | ((Input | Command | Sail | Launch | IslandAdminCommand) & { islandRevision?: number })

export function isConnectMessage(message: ClientMessage): message is Connect {
  return message.type === 'enter' || message.type === 'host' || message.type === 'join'
}
export interface Peer extends Profile {
  id: string
  pose: Pose
  motion: Motion
  ride?: TransitRide
  glide?: GliderPose
  rest?: Rest
  offhandTorch?: number
  strike: number
  adminRole?: 'fixed' | 'delegated'
  canReceiveAdmin?: true
}

export interface RoomRecord {
  code: string
  island?: string
  location?: IslandLocation
  seed: string
  generator: number
  width?: IslandWidth
  depth?: IslandWidth
  shape?: IslandOutline
  biome?: WorldBiome
  time: number
  weatherTime?: number
  weatherOverride?: PatternId | null
  skyOverride?: SkyPreset | null
  effectOverride?: EffectId | null
  islandRevision?: number
  owner?: string
  administrators?: string[]
  windTravel?: WindTravel
  deltas: number[]
  fires: FireRecord[]
  chests?: ChestRecord[]
  furnaces?: FurnaceRecord[]
  mode?: Mode
  players?: Record<string, StoredPlayer>
  positions?: Record<string, Pose>
  achievements?: Record<string, AchievementData>
}

export type { PlayerProgress }
/** Feedback the client presents for a confirmed character change. */
export type PlayerCue = 'craft' | 'pickup' | 'eat'
export type StoredPlayer = PlayerProgress & { revision?: number }
export type CharacterProgress = PlayerProgress & { revision: number }
export type FlowChange = [x: number, y: number, z: number, level: number]
export interface AccountInfo {
  enabled: boolean
  unavailable?: true
  profile?: { name: string; avatar?: Avatar; code?: string; startCode?: string }
}
export type Welcome = {
  type: 'welcome'; avatar?: Avatar; id: string; pose: Pose; mode: Mode; island: string; player?: PlayerProgress; legacyPending?: true
  metro?: MetroNetwork
  admin?: true; reset?: true; recovered?: true; achievements?: AchievementView; diagnosticsPing?: true
  /** Würfeltaler balance of the account. */
  taler: number
  /** Set for server-wide admins, who may grant themselves Taler for testing. */
  serverAdmin?: true
  /** Charges already burning on the island. */
  primed?: TntFuse[]
  /** Quests under way on the island, for the quest tracker. */
  quests?: QuestView[]
  /** NPCs with quests the player can take on, for the marks above their heads. */
  questOffers?: number[]
} &
  Omit<RoomRecord, 'players' | 'positions' | 'chests' | 'furnaces' | 'mode' | 'island' | 'owner' | 'administrators' | 'achievements'>
export type ServerMessage = Welcome | AppearanceChange |
  { type: 'pong'; id: number } |
  { type: 'appearance-refused'; message: string } |
  { type: 'sail-refused'; message: string } |
  { type: 'admin-result'; success: boolean; message: string; creative?: boolean } |
  { type: 'admin-role'; admin: boolean } |
  { type: 'teleport'; pose: Pose; movementRevision: number } |
  { type: 'rest'; pose: Pose; movementRevision: number; rest: Rest; cell: Vec3 } |
  { type: 'cableway-move'; pose: Pose; movementRevision: number; ride?: CablewayRide; label: string } |
  { type: 'metro-move'; pose: Pose; movementRevision: number; ride?: MetroRide; label: string } |
  ({ type: 'state'; time: number; weatherTime: number; windTravel: WindTravel; peers: Peer[]; unicorns?: UnicornSample[] } &
    Pick<RoomRecord, 'weatherOverride' | 'skyOverride' | 'effectOverride'>) |
  ({ type: 'block' } & BlockChange) |
  { type: 'water'; changes: FlowChange[] } |
  { type: 'fire'; fires: FireRecord[]; ignition?: Vec3 } |
  { type: 'player'; player: PlayerProgress; station: Vec3 | null; heat?: number; cue?: PlayerCue } |
  { type: 'health'; offshore: OffshoreState; satiation: number } |
  { type: 'achievements'; view: AchievementView; unlocks: Unlock[] } |
  { type: 'wallet'; taler: number; change: number } |
  { type: 'mining'; target: Vec3 | null; slot: number; progress: number } |
  { type: 'station'; cell: Vec3; heat?: number } |
  { type: 'chest'; chest: ChestView | null; open?: true; player?: PlayerProgress } |
  { type: 'return'; pose: Pose; cause?: Hazard } |
  { type: 'notice'; message: string } |
  NpcUpdate |
  NpcDialogue |
  NpcQuest |
  QuestTracker |
  NpcTrade |
  MobUpdate |
  CombatUpdate |
  CombatEvents |
  AllyUpdate |
  TntPrimed |
  TntExplode |
  { type: 'error'; message: string; retry?: true; upgrade?: true }

/**
 * The lists of the trader `npc` for one player with the player's balance; `open` asks the client to show the trade
 * panel, `deal` reports the trade that led to the update.
 */
export type NpcTrade = { type: 'npc-trade'; npc: number; taler: number; open?: true; deal?: TradeDeal } & TradeOffers

/** A choice in an NPC dialogue: one of its quests in the state the player is in, its stall or more small talk. */
export type DialogueOption = { kind: 'book'; title: string; page: number } | { kind: 'quest'; quest: string; title: string; state: QuestState } | { kind: 'trade' } | { kind: 'chat' }
/** What the NPC `npc` says to the player who talks to it, with the choices the player has. */
export type NpcDialogue = { type: 'npc-dialogue'; npc: number; text: string; options: DialogueOption[] }
/** The quest `quest` as the NPC `npc` presents it to the player. */
export type NpcQuest = { type: 'npc-quest'; npc: number; quest: QuestView }
/** The quests the player has under way on this island, for the quest tracker, and the NPCs with quests to take on. */
export type QuestTracker = { type: 'quests'; quests: QuestView[]; offers: number[] }

/** A charge was lit: its block is gone and it goes off at the island weather time `detonateAt`. */
export type TntPrimed = { type: 'tnt-primed' } & TntFuse

/**
 * A charge went off at `cell`: the listed cells are air now, with the blocks they held for the debris. `impulse` is the
 * velocity the blast gives the receiving player, absent when it does not reach them.
 */
export type TntExplode = { type: 'tnt-explode'; id: number; cell: Vec3; radius: number; removed: readonly BlastCell[]; impulse?: Vec3 }

/** Mobs coming into a player's view, new poses and health of known ones and mobs leaving the view. */
export type MobUpdate = { type: 'mobs'; enter?: MobCard[]; poses?: MobPose[]; leave?: number[] }
/** The combat side of the receiving player's character: class, level, resource, target, cooldowns and effects. */
export type CombatUpdate = { type: 'combat' } & CombatState
/** What happened in the fights near the receiving player since the last message. */
export type CombatEvents = { type: 'combat-events'; events: CombatEvent[] }
/** How all other fighting characters on the island are. */
export type AllyUpdate = { type: 'allies'; allies: AllyCard[] }

/** NPCs coming into a player's view, new poses of known ones and NPCs leaving the view. */
export type NpcUpdate = { type: 'npcs'; enter?: NpcCard[]; poses?: NpcPose[]; leave?: number[] }

const QUEST_ACTIONS: readonly QuestAction[] = ['view', 'accept', 'complete', 'abandon']

export const validCode = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-HJ-NP-Z2-9]{7}$/.test(value)

const validKey = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{32}$/.test(value)
const optionalKey = (value: unknown) => value === undefined || validKey(value)
const optionalFlag = (value: unknown) => value === undefined || value === true
const validSeed = (value: unknown) => typeof value === 'string' && value.length <= 80
const validMode = (value: unknown) => value === 'free' || value === 'collect'

function finite(value: unknown, minimum: number, maximum: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= minimum && value <= maximum
}

const integer = (value: unknown, min: number, max: number) => finite(value, min, max) && Number.isInteger(value)

function vector(value: unknown): value is Vec3 {
  return Array.isArray(value) && value.length === 3 &&
    finite(value[0], -1_000_000, 1_000_000) && finite(value[1], MIN_Y, HEIGHT) && finite(value[2], -1_000_000, 1_000_000)
}

function validLook(value: unknown): value is Pick<Pose, 'yaw' | 'pitch'> {
  if (!value || typeof value !== 'object') return false
  const { yaw, pitch } = value as Partial<Pose>
  return finite(yaw, -7, 7) && finite(pitch, -1.55, 1.55)
}

export function validPose(value: unknown): value is Pose {
  return validLook(value) && 'position' in value && vector(value.position)
}

function validRest(value: unknown): value is Rest {
  if (!value || typeof value !== 'object') return false
  const { kind, yaw } = value as Partial<Rest>
  return REST_KINDS.includes(kind as Rest['kind']) && finite(yaw, -7, 7)
}

function validGliderPose(value: unknown): value is GliderPose {
  if (!value || typeof value !== 'object') return false
  const { yaw, pitch, bank } = value as Partial<GliderPose>
  return finite(yaw, -7, 7) && finite(pitch, -.42, .24) && finite(bank, -.42, .42)
}

export function readClientMessage(raw: string): ClientMessage | null {
  let message: ClientMessage
  try { message = JSON.parse(raw) } catch { return null }
  if (!message || typeof message !== 'object') return null
  if (message.type === 'ping') return integer(message.id, 1, Number.MAX_SAFE_INTEGER) ? message : null
  if (message.type === 'appearance') return validAvatar(message.avatar) ? message : null
  if (message.type !== 'host' && message.type !== 'enter' && message.islandRevision !== undefined && !validIslandRevision(message.islandRevision)) return null
  if (isIslandAdminCommand(message)) {
    return validIslandAdmin(message) ? message : null
  }
  if (message.type === 'input') {
    const { target, item, motion, mine, place, force } = message
    if (!validPose(message.pose) || !integer(item, 0, 0xffff) || (item !== Block.Air && !itemInfo(item)) || !MOTIONS.includes(motion) ||
      (message.glide !== undefined && (motion !== 'Jump' || !validGliderPose(message.glide))) ||
      (message.rest !== undefined && (motion !== 'Idle' || !validRest(message.rest))) ||
      (message.offhandTorch !== undefined && (!integer(message.offhandTorch, 0, 0xffff) || !isHandTorch(message.offhandTorch))) ||
      (message.slot !== undefined && !integer(message.slot, 0, HOTBAR_SIZE - 1)) ||
      (message.movementRevision !== undefined && !validIslandRevision(message.movementRevision)) ||
      (message.held !== undefined && typeof message.held !== 'boolean') ||
      (message.eat !== undefined && typeof message.eat !== 'boolean') ||
      (message.interact !== undefined && typeof message.interact !== 'boolean') ||
      typeof mine !== 'boolean' || typeof place !== 'boolean' || typeof force !== 'boolean') return null
    return target === null || (vector(target) && target.every(Number.isInteger) && inBounds(...target, MAX_ISLAND_WIDTH)) ? message : null
  }
  if (message.type === 'stop' || message.type === 'resume' || message.type === 'return' || message.type === 'chest-close' ||
    message.type === 'sort' || message.type === 'furnace-light') return message
  if (message.type === 'metro-lift') return integer(message.stop, 0, 255) && typeof message.exit === 'boolean' ? message : null
  if (message.type === 'metro-board') return integer(message.stop, 0, 255) ? message : null
  if (message.type === 'cableway-board') return integer(message.line, 0, 255) &&
    (message.station === 'valley' || message.station === 'mountain') ? message : null
  if (message.type === 'metro-exit') return message.look === undefined || validLook(message.look) ? message : null
  if (message.type === 'cableway-exit') return message
  if (message.type === 'talk') return integer(message.npc, 0, MAX_NPCS - 1) ? message : null
  if (message.type === 'npc-ask') return integer(message.npc, 0, MAX_NPCS - 1) && (message.topic === 'chat' || message.topic === 'trade' || message.topic === 'book' && integer(message.page, 0, 65535)) ? message : null
  if (message.type === 'quest') return integer(message.npc, 0, MAX_NPCS - 1) && typeof message.quest === 'string' &&
    /^q\d{1,3}$/.test(message.quest) && QUEST_ACTIONS.includes(message.action) ? message : null
  if (message.type === 'trade') return integer(message.npc, 0, MAX_NPCS - 1) && integer(message.item, 1, 0xffff) &&
    (message.side === 'buy' || message.side === 'sell') && integer(message.count, 1, STACK_LIMIT) ? message : null
  if (message.type === 'combat-class') return (CLASS_IDS as readonly string[]).includes(message.class) ? message : null
  if (message.type === 'combat-target') return (message.mob === null || integer(message.mob, 0, MAX_MOB_ID)) &&
    (message.attack === undefined || typeof message.attack === 'boolean') ? message : null
  if (message.type === 'combat-use') return integer(message.slot, 0, ABILITY_SLOTS - 1) &&
    (message.mob === undefined || integer(message.mob, 0, MAX_MOB_ID)) &&
    (message.ally === undefined || typeof message.ally === 'string' && /^[\w-]{1,64}$/.test(message.ally)) ? message : null
  if (message.type === 'launch') return (message.code === undefined || validCode(message.code)) &&
    !('course' in message || 'liner' in message) ? message : null
  if (message.type === 'sail') return validCode(message.code) && optionalKey(message.legacyKey) && optionalFlag(message.liner) ? message : null
  if (message.type === 'explore') return validCourse(message.course) && optionalFlag(message.liner) ? message : null
  if (message.type === 'move') return integer(message.from, 0, INVENTORY_SIZE - 1) &&
    integer(message.to, 0, INVENTORY_SIZE - 1) ? message : null
  if (message.type === 'chest-move') return integer(message.from, 0, TRANSFER_SLOTS - 1) &&
    integer(message.to, 0, TRANSFER_SLOTS - 1) ? message : null
  if (message.type === 'chest-fill') return integer(message.slot, 0, CHEST_SIZE - 1) &&
    (message.id === null || (integer(message.id, 0, 0xffff) && message.id !== Block.Water && isCreativeItem(message.id))) ? message : null
  if (message.type === 'craft') return integer(message.recipe, 0, recipes.length - 1) &&
    integer(message.amount, 1, INVENTORY_SIZE * STACK_LIMIT) ? message : null
  if (!isConnectMessage(message)) return null
  if (typeof message.name !== 'string' || !message.name.trim() || message.name.length > 24 ||
    /[\u0000-\u001f\u007f]/u.test(message.name) || !validAvatar(message.avatar)) return null
  message.name = message.name.trim()
  if (!optionalKey(message.key) || (message.account !== undefined && message.account !== 'watchyt') ||
    (message.protocol !== undefined && !integer(message.protocol, 1, Number.MAX_SAFE_INTEGER))) return null
  if (message.type === 'enter') return message
  if (message.type === 'join') {
    return validCode(message.code) && optionalKey(message.legacyKey) &&
      (message.resume === undefined || validPose(message.resume)) ? message : null
  }
  return !('lunar' in message || 'location' in message || 'biome' in message) && validSeed(message.seed) &&
    (message.island === undefined || validIslandName(message.island)) &&
    (message.mode === undefined || validMode(message.mode)) ? message : null
}
