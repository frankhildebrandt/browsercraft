import { workBatch, DeferredWork } from 'slop3.js/simulation/work'
import { Block } from './block-ids'
import { AREA, MIN_Y, SIZE, UNKNOWN, cellCoordinates, cellIndex, chunkOf, columnKey, compareCells } from './grid'
import type { Vec3 } from './grid'
import { cooledLava, flowingLava, isLava, LAVA_STRENGTH, lavaStrength } from './lava-level'
import { CARDINALS, waterStrength } from './water-level'
import type { World } from './world'

const STEP = .28
const BUDGET = 96
const CONTACTS: readonly Vec3[] = [[0, -1, 0], [0, 1, 0], ...CARDINALS.map(([x, z]): Vec3 => [x, 0, z])]

/** Advance only active cells, including contacts with water that cannot enter the lava cell. */
export class LavaFlow {
  private readonly pending = new Set<number>()
  private readonly cooling = new Map<number, number>()
  private readonly waiting = new DeferredWork<string, number>()
  private elapsed = 0
  private rotation = 0

  constructor(private readonly world: World) {}

  wake(x: number, y: number, z: number) {
    this.queue(x, y, z)
    for (const [dx, dy, dz] of CONTACTS) this.queue(x + dx, y + dy, z + dz)
  }

  columnLoaded(cx: number, cz: number, data: Uint16Array, baseY = 0) {
    const key = columnKey(cx, cz)
    for (const address of this.waiting.take(key)) this.rouse(cellCoordinates(address))
    for (let index = data.indexOf(Block.Lava); index >= 0; index = data.indexOf(Block.Lava, index + 1)) {
      this.rouse([cx * SIZE + index % SIZE, baseY + Math.floor(index / AREA), cz * SIZE + Math.floor(index / SIZE) % SIZE])
    }
  }

  advance(dt: number, occupied?: (cell: Vec3) => boolean) {
    const cooled = this.quenchContacts(occupied)
    if (!this.pending.size) {
      this.elapsed = 0
      return cooled
    }
    this.elapsed += Math.min(dt, STEP)
    if (this.elapsed + 1e-9 < STEP) return cooled
    this.elapsed -= STEP
    this.rotation = (this.rotation + 1) % CARDINALS.length
    const ready = workBatch(BUDGET, compareCells, this.pending)
    for (const address of ready) this.pending.delete(address)
    let changed = cooled
    const movedInto = new Set<number>()
    for (const address of ready) {
      const cell = cellCoordinates(address)
      if (this.cooling.has(address) || movedInto.has(address)) continue
      const level = this.world.voxelAt(...cell)
      if (!isLava(level)) continue
      const target = this.destination(cell, lavaStrength(level))
      if (!target) continue
      const { next, transfer, amount } = target
      if (this.world.moveLava(cell, next, flowingLava(lavaStrength(level) - transfer), flowingLava(amount + transfer))) {
        movedInto.add(cellIndex(...next))
        changed = true
      }
    }
    return changed
  }

  private quenchContacts(occupied?: (cell: Vec3) => boolean) {
    let checked = 0, changed = false
    const limit = Math.min(this.cooling.size, BUDGET)
    for (const [address, coolant] of this.cooling) {
      if (checked++ >= limit) break
      this.cooling.delete(address)
      const cell = cellCoordinates(address)
      const level = this.world.voxelAt(...cell)
      if (!isLava(level)) continue
      if (occupied?.(cell)) {
        this.cooling.set(address, coolant)
        continue
      }
      if (this.world.solidifyLava(cell, cooledLava(level, coolant))) changed = true
    }
    return changed
  }

  private destination([x, y, z]: Vec3, available: number) {
    const cell: Vec3 = [x, y, z]
    const lower: Vec3 = [x, y - 1, z]
    const below = this.capacity(lower, cell)
    if (below < LAVA_STRENGTH) return { next: lower, amount: below, transfer: Math.min(available, LAVA_STRENGTH - below) }
    for (let offset = 0; offset < CARDINALS.length; offset++) {
      const [dx, dz] = CARDINALS[(this.rotation + offset) % CARDINALS.length]
      const next: Vec3 = [x + dx, y, z + dz]
      const amount = this.capacity(next, cell)
      if (amount >= available) continue
      const edge = amount === 0 && this.capacity([next[0], y - 1, next[2]], cell) < LAVA_STRENGTH
      const transfer = edge ? Math.ceil(available / 2) : Math.floor((available - amount) / 2)
      if (transfer) return { next, transfer, amount }
    }
  }

  private capacity([x, y, z]: Vec3, origin: Vec3) {
    if (y <= MIN_Y || !this.world.inBounds(x, y, z) || this.world.dock.voxel(x, y, z) !== undefined) return LAVA_STRENGTH
    const voxel = this.world.voxelAt(x, y, z)
    if (voxel === UNKNOWN) this.wait(x, z, origin)
    return voxel === Block.Air ? 0 : lavaStrength(voxel) || LAVA_STRENGTH
  }

  /** Queue a loaded cell that can flow on or touches water. A level lake stays asleep, so it never delays moving lava. */
  private rouse(cell: Vec3) {
    const [x, y, z] = cell
    if (!isLava(this.world.voxelAt(x, y, z))) return
    let restless = false
    for (const [dx, dy, dz] of CONTACTS) {
      const next: Vec3 = [x + dx, y + dy, z + dz]
      const flows = this.capacity(next, cell) < LAVA_STRENGTH && dy <= 0
      restless ||= flows || waterStrength(this.world.voxelAt(...next)) > 0
    }
    if (restless) this.queue(x, y, z)
  }

  private queue(x: number, y: number, z: number) {
    if (!isLava(this.world.voxelAt(x, y, z))) return
    const address = cellIndex(x, y, z)
    const cell: Vec3 = [x, y, z]
    let coolant = this.cooling.get(address) ?? 0
    for (const [dx, dy, dz] of CONTACTS) {
      const nx = x + dx, nz = z + dz
      const voxel = this.world.voxelAt(nx, y + dy, nz)
      if (voxel === UNKNOWN) this.wait(nx, nz, cell)
      else coolant = Math.max(coolant, waterStrength(voxel))
    }
    if (coolant) this.cooling.set(address, coolant)
    this.pending.add(address)
  }

  private wait(x: number, z: number, source: Vec3) {
    const key = columnKey(chunkOf(x), chunkOf(z))
    this.waiting.add(key, cellIndex(...source))
  }
}
