import { Block, blocks, isCreativeItem } from '../world/blocks'
import { COAST_GENERATOR_VERSION, HEIGHT, SIZE, inBounds, insideIsland } from '../world/grid'
import type { Vec3 } from '../world/grid'
import { REACH } from '../world/raycast'
import { World } from '../world/world'
import { Fires } from './fire'
import type { FireRecord } from './fire'
import { HOTBAR_SIZE, Inventory } from './inventory'
import type { Slots } from './inventory'
import { OffshoreHealth } from './offshore'
import type { OffshoreState } from './offshore'
import { PlayerController, bodyClear } from './player'
import type { Pose } from './player'

export type Mode = 'free' | 'collect'
export const modeName = (mode: Mode) => mode === 'free' ? 'Freies Bauen' : 'Erkunden und Sammeln'
export const DEFAULT_BAR = [Block.Meadow, Block.Boards, Block.Stone, Block.Sand, Block.Log, Block.Leaves, Block.Slabs, Block.Glow]
export type Tutorial = 0 | 1 | 2 | 3 | 4 | 5

export interface SessionData {
  id: string
  name: string
  seed: string
  mode: Mode
  pose: Pose
  inventory: Slots
  bar: number[]
  selected: number
  time: number
  tutorial: Tutorial
  deltas: Uint32Array
  offshore?: OffshoreState
  fires?: FireRecord[]
  generator?: number
}

export function startPose(world: World): Pose {
  return { position: [.5, world.terrain.surface(0, 0) + 1, .5], yaw: -.12, pitch: -.14 }
}

export class Session {
  readonly world: World
  readonly player: PlayerController
  readonly inventory: Inventory
  readonly bar: number[]
  readonly offshore: OffshoreHealth
  readonly fire: Fires
  selected: number
  time: number
  tutorial: Tutorial
  bench: Vec3 | null = null
  private distance = 0

  constructor(
    readonly id: string, readonly name: string, readonly seed: string, readonly mode: Mode, saved?: SessionData,
    realm?: { world: World; fire: Fires },
  ) {
    this.world = realm?.world ?? new World(id, seed, saved?.deltas, saved?.generator === 1 ? COAST_GENERATOR_VERSION : saved?.generator)
    this.player = new PlayerController(saved ? structuredClone(saved.pose) : startPose(this.world), this.world.read, this.world.submerged)
    this.inventory = new Inventory(saved?.inventory)
    this.offshore = new OffshoreHealth(saved?.offshore)
    this.fire = realm?.fire ?? new Fires(this.world, saved?.fires)
    this.bar = saved?.bar.slice() ?? DEFAULT_BAR.slice()
    this.selected = saved?.selected ?? 0
    this.time = saved?.time ?? 78
    this.tutorial = saved?.tutorial ?? 0
  }

  stepOffshore(dt: number): boolean {
    if (this.mode !== 'collect') return false
    const [x, y, z] = this.player.pose.position
    const outside = !insideIsland(x, z)
    return this.offshore.advance(dt, outside, outside && this.world.submerged(x, y + .05, z))
  }

  get selectedId() {
    return (this.mode === 'free' ? this.bar[this.selected] : this.inventory.slots[this.selected]?.id) ?? Block.Air
  }

  get hasBench() {
    const cell = this.bench
    if (!cell || this.world.read(...cell) !== Block.Bench) return false
    const distance = Math.hypot(...this.player.eye.map((value, axis) => value - Math.max(cell[axis], Math.min(cell[axis] + 1, value))))
    return distance <= REACH + 1e-5
  }

  select(index: number) {
    this.selected = (index + HOTBAR_SIZE) % HOTBAR_SIZE
  }

  moved(distance: number): boolean {
    if (this.tutorial !== 0) return false
    this.distance += distance
    return this.distance >= 1.6 && this.advance(0)
  }

  advance(step: Tutorial): boolean {
    if (this.tutorial !== step) return false
    this.tutorial = Math.min(5, step + 1) as Tutorial
    return true
  }

  assign(index: number, id: number): boolean {
    if (this.mode !== 'free' || !isCreativeItem(id) || index < 0 || index >= HOTBAR_SIZE) return false
    this.bar[index] = id
    this.select(index)
    return true
  }

  /** Find a supported, dry and unobstructed return position in loaded columns. */
  findReturn(): Pose | null {
    for (let radius = 0; radius < SIZE; radius++) {
      for (let z = -radius; z <= radius; z++) {
        for (let x = -radius; x <= radius; x++) {
          if (Math.max(Math.abs(x), Math.abs(z)) !== radius) continue
          const position = this.returnColumn(x, z)
          if (position) return { ...startPose(this.world), position }
        }
      }
    }
    return null
  }

  private returnColumn(x: number, z: number): Vec3 | null {
    const originY = this.world.terrain.surface(x, z) + 1
    for (let offset = 0; offset < HEIGHT; offset++) {
      for (const y of offset ? [originY + offset, originY - offset] : [originY]) {
        if (y < 1 || !inBounds(x, y + 1, z)) continue
        if (this.world.read(x, y, z) !== Block.Air || this.world.read(x, y + 1, z) !== Block.Air) continue
        if (!blocks[this.world.read(x, y - 1, z)]?.solid) continue
        const position: Vec3 = [x + .5, y, z + .5]
        if (bodyClear(position, this.world.read)) return position
      }
    }
    return null
  }

  snapshot(): SessionData {
    return {
      id: this.id, name: this.name, seed: this.seed, mode: this.mode, pose: structuredClone(this.player.pose),
      inventory: this.inventory.snapshot(), bar: this.bar.slice(), selected: this.selected,
      time: this.time, tutorial: this.tutorial, deltas: this.world.snapshot(),
      offshore: this.mode === 'collect' ? this.offshore.snapshot() : undefined,
      fires: this.fire.snapshot(),
      generator: this.world.terrain.version,
    }
  }
}

