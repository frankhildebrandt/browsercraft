import { Block, itemInfo } from '../world/blocks'
import { inBounds } from '../world/grid'
import type { Vec3 } from '../world/grid'
import type { FireRecord } from '../game/fire'
import type { Pose } from '../game/player'
import { HOTBAR_SIZE, INVENTORY_SIZE, STACK_LIMIT } from '../game/inventory'
import type { Slots } from '../game/inventory'
import type { OffshoreState } from '../game/offshore'
import type { Mode } from '../game/session'

export const AVATARS = [
  { id: 'runa', name: 'Runa' },
  { id: 'taro', name: 'Taro' },
  { id: 'mira', name: 'Mira' },
] as const
export type Avatar = typeof AVATARS[number]['id']
export const MOTIONS = ['Idle', 'Walk', 'Run', 'Jump', 'Swim', 'Fly'] as const
export type Motion = typeof MOTIONS[number]
export const ROOM_SIZE = 8
export const PROTOCOL = 5

export interface Actions { mine: boolean; place: boolean; force: boolean }
export interface Input extends Actions {
  type: 'input'
  pose: Pose
  item: number
  motion: Motion
  target: Vec3 | null
  slot?: number
  held?: boolean
}

export interface Profile { name: string; avatar: Avatar }
export type Connect = Profile & { key?: string } &
  ({ type: 'host'; seed: string; mode?: Mode; island?: string } | { type: 'join'; code: string })
export interface Sail { type: 'sail'; code: string; key: string }
export type Command =
  { type: 'stop' | 'resume' | 'return' } |
  { type: 'move'; from: number; to: number } |
  { type: 'craft'; recipe: number; amount: number }
export type ClientMessage = Connect | Input | Command | Sail
export interface Peer extends Profile {
  id: string
  pose: Pose
  motion: Motion
  strike: number
}

export interface RoomRecord {
  code: string
  island?: string
  seed: string
  generator: number
  time: number
  deltas: number[]
  fires: FireRecord[]
  mode?: Mode
  players?: Record<string, PlayerProgress>
}

export interface PlayerProgress { inventory: Slots; offshore: OffshoreState }
export type FlowChange = [x: number, y: number, z: number, level: number]
export interface Island {
  code: string
  name: string
  mode: Mode
  count: number
}
export type Welcome = { type: 'welcome'; id: string; pose: Pose; mode: Mode; island: string; player?: PlayerProgress } &
  Omit<RoomRecord, 'players' | 'mode' | 'island'>
export type ServerMessage = Welcome |
  { type: 'sail-refused'; message: string } |
  { type: 'state'; time: number; peers: Peer[] } |
  { type: 'block'; cell: Vec3; block: number; falling?: true } |
  { type: 'water'; changes: FlowChange[] } |
  { type: 'fire'; fires: FireRecord[] } |
  { type: 'player'; player: PlayerProgress; bench: Vec3 | null } |
  { type: 'health'; offshore: OffshoreState } |
  { type: 'mining'; target: Vec3 | null; slot: number; progress: number } |
  { type: 'bench'; cell: Vec3 } |
  { type: 'return'; pose: Pose; drowned: boolean } |
  { type: 'notice' | 'error'; message: string }

export const validCode = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-HJ-NP-Z2-9]{7}$/.test(value)

export const validIslandName = (name: unknown): name is string =>
  typeof name === 'string' && name.length <= 42 && Boolean(name.trim()) && !/[\u0000-\u001f\u007f]/u.test(name)

const validKey = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{32}$/.test(value)

function finite(value: unknown, minimum: number, maximum: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= minimum && value <= maximum
}

const integer = (value: unknown, min: number, max: number) => finite(value, min, max) && Number.isInteger(value)

function vector(value: unknown): value is Vec3 {
  return Array.isArray(value) && value.length === 3 &&
    finite(value[0], -1_000_000, 1_000_000) && finite(value[1], 0, 1_000_000) && finite(value[2], -1_000_000, 1_000_000)
}

function pose(value: unknown): value is Pose {
  if (!value || typeof value !== 'object') return false
  const { position, yaw, pitch } = value as Partial<Pose>
  return vector(position) && finite(yaw, -7, 7) && finite(pitch, -1.55, 1.55)
}

export function readClientMessage(raw: string): ClientMessage | null {
  let message: ClientMessage
  try { message = JSON.parse(raw) } catch { return null }
  if (!message || typeof message !== 'object') return null
  if (message.type === 'input') {
    const { target, item, motion, mine, place, force } = message
    if (!pose(message.pose) || !integer(item, 0, 255) || (item !== Block.Air && !itemInfo(item)) || !MOTIONS.includes(motion) ||
      (message.slot !== undefined && !integer(message.slot, 0, HOTBAR_SIZE - 1)) ||
      (message.held !== undefined && typeof message.held !== 'boolean') ||
      typeof mine !== 'boolean' || typeof place !== 'boolean' || typeof force !== 'boolean') return null
    return target === null || (vector(target) && target.every(Number.isInteger) && inBounds(...target)) ? message : null
  }
  if (message.type === 'stop' || message.type === 'resume' || message.type === 'return') return message
  if (message.type === 'sail') return validCode(message.code) && validKey(message.key) ? message : null
  if (message.type === 'move') return integer(message.from, 0, INVENTORY_SIZE - 1) &&
    integer(message.to, 0, INVENTORY_SIZE - 1) ? message : null
  if (message.type === 'craft') return integer(message.recipe, 0, 255) &&
    integer(message.amount, 1, INVENTORY_SIZE * STACK_LIMIT) ? message : null
  if (message.type !== 'host' && message.type !== 'join') return null
  if (typeof message.name !== 'string' || !message.name.trim() || message.name.length > 24 ||
    /[\u0000-\u001f\u007f]/u.test(message.name) || !AVATARS.some(avatar => avatar.id === message.avatar)) return null
  message.name = message.name.trim()
  if (message.key !== undefined && !validKey(message.key)) return null
  if (message.type === 'join') return validCode(message.code) ? message : null
  return typeof message.seed === 'string' && message.seed.length <= 80 &&
    (message.island === undefined || validIslandName(message.island)) &&
    (message.mode === undefined || message.mode === 'free' || message.mode === 'collect') ? message : null
}
