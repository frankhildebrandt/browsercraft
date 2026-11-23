import { Block } from './block-ids'
import { HEIGHT, MIN_Y, cellCoordinates, cellIndex, compareCells } from './grid'
import type { Vec3 } from './grid'
import { CARDINALS, FALLING_WATER, WATER_STRENGTH, flowingWater, waterStrength } from './water-level'
import type { World } from './world'

const TICK = .10
const WORK_LIMIT = 512
const PRESSURE_LIMIT = 512
const NEIGHBORS: readonly Vec3[] = [...CARDINALS.map(([x, z]): Vec3 => [x, 0, z]), [0, 1, 0], [0, -1, 0]]

interface Surface { cell: Vec3; volume: number; head: number }
interface Displacement { cell: Vec3; level: number }

export class WaterFlow {
  private readonly pending = new Set<number>()
  private readonly amounts = new Map<number, number>()
  private readonly falling = new Set<number>()
  private timer = 0
  private rotation = 0

  constructor(private readonly world: World) {}

  wake(x: number, y: number, z: number) {
    for (const [dx, dz] of CARDINALS) this.queue(x + dx, y, z + dz)
    this.queue(x, y, z)
    this.queue(x, y - 1, z)
    this.queue(x, y + 1, z)
  }

  advance(dt: number): boolean {
    if (!this.pending.size) {
      this.timer = 0
      return false
    }
    this.timer += dt
    if (this.timer + 1e-9 < TICK) return false
    this.timer = Math.max(0, this.timer - TICK)
    this.amounts.clear()
    this.falling.clear()
    this.rotation = (this.rotation + 1) % CARDINALS.length
    const ready: number[] = []
    for (const index of this.pending) {
      if (ready.length >= WORK_LIMIT) break
      ready.push(index)
    }
    ready.sort(compareCells)
    for (const index of ready) {
      this.pending.delete(index)
      this.move(index)
    }
    this.equalizePools(ready)
    let changed = false
    for (const [index, amount] of this.amounts) {
      const cell = cellCoordinates(index)
      const level = amount === WATER_STRENGTH && this.falling.has(index) ? FALLING_WATER : flowingWater(amount)
      if (this.world.writeFlow(...cell, level)) changed = true
    }
    return changed
  }

  /** Communicating pools can exchange volume through a saturated connection. */
  private equalizePools(ready: readonly number[]) {
    const visited = new Set<number>()
    for (const index of ready) {
      if (visited.size >= PRESSURE_LIMIT) break
      const [x, y, z] = cellCoordinates(index)
      if (!this.full(x, y, z) && (y <= 1 || !this.full(x, y - 1, z))) continue
      const start = this.full(x, y, z) ? index : cellIndex(x, y - 1, z)
      if (visited.has(start)) continue
      visited.add(start)
      const queue = [start]
      let highest: Surface | undefined
      let lowest: Surface | undefined
      for (let cursor = 0; cursor < queue.length; cursor++) {
        const [px, py, pz] = cellCoordinates(queue[cursor])
        const top: Vec3 = [px, py + 1, pz]
        if (this.passable(...top)) {
          const volume = this.amount(...top)
          if (volume < WATER_STRENGTH) {
            const surface = { cell: top, volume, head: top[1] * WATER_STRENGTH + volume }
            if (!lowest || surface.head < lowest.head) lowest = surface
            if (!highest || surface.head > highest.head) {
              highest = volume ? surface : { cell: [px, py, pz], volume: WATER_STRENGTH, head: surface.head }
            }
          }
        }
        for (const [dx, dy, dz] of NEIGHBORS) {
          if (visited.size >= PRESSURE_LIMIT) break
          const nx = px + dx, ny = py + dy, nz = pz + dz
          if (!this.world.inBounds(nx, ny, nz) || !this.full(nx, ny, nz)) continue
          const neighbor = cellIndex(nx, ny, nz)
          if (visited.has(neighbor)) continue
          visited.add(neighbor)
          queue.push(neighbor)
        }
      }
      if (!highest || !lowest) continue
      const half = Math.floor((highest.head - lowest.head) / 2)
      const volume = Math.min(half, highest.volume, WATER_STRENGTH - lowest.volume)
      if (volume <= 0) continue
      this.amounts.set(cellIndex(...lowest.cell), lowest.volume + volume)
      this.amounts.set(cellIndex(...highest.cell), highest.volume - volume)
    }
  }

  private full(x: number, y: number, z: number) {
    if (this.amount(x, y, z) !== WATER_STRENGTH) return false
    const index = cellIndex(x, y, z)
    return !this.falling.has(index) &&
      (this.world.voxelAt(x, y, z) !== FALLING_WATER || this.amounts.has(index))
  }

  /** Send the available volume down first, then balance neighboring surfaces. */
  private move(index: number) {
    const [x, y, z] = cellCoordinates(index)
    if (!this.passable(x, y, z)) return
    let available = this.amount(x, y, z)
    if (this.world.voxelAt(x, y, z) === FALLING_WATER) this.amounts.set(index, available)
    if (available && this.passable(x, y - 1, z)) {
      const lower = cellIndex(x, y - 1, z)
      const volume = this.amount(x, y - 1, z)
      const transfer = Math.min(available, WATER_STRENGTH - volume)
      if (transfer > 0) {
        this.amounts.set(lower, volume + transfer)
        if (this.passable(x, y - 2, z) && this.amount(x, y - 2, z) < WATER_STRENGTH) {
          this.falling.add(lower)
        }
        this.amounts.set(index, available - transfer)
        return
      }
    }

    for (let offset = 0; offset < CARDINALS.length; offset++) {
      const [dx, dz] = CARDINALS[(offset + this.rotation) % CARDINALS.length]
      const nx = x + dx, nz = z + dz
      if (!available || !this.passable(nx, y, nz)) continue
      const volume = this.amount(nx, y, nz)
      const transfer = Math.floor((available - volume) / 2)
      if (transfer <= 0) continue
      this.amounts.set(cellIndex(nx, y, nz), volume + transfer)
      available -= transfer
      this.amounts.set(index, available)
    }
  }

  /** Find enough connected capacity before committing a block in a wet cell. */
  makeRoom(cell: Vec3, volume: number): Displacement[] | null {
    const required = volume
    const queue = [cell]
    const seen = new Set([cellIndex(...cell)])
    const edits: Displacement[] = []
    for (let cursor = 0; cursor < queue.length && cursor < WORK_LIMIT; cursor++) {
      const [x, y, z] = queue[cursor]
      for (const [dx, dy, dz] of NEIGHBORS) {
        const next: Vec3 = [x + dx, y + dy, z + dz]
        if (!this.passable(...next)) continue
        const key = cellIndex(...next)
        if (seen.has(key)) continue
        seen.add(key)
        const depth = waterStrength(this.world.voxelAt(...next))
        const transfer = Math.min(WATER_STRENGTH - depth, volume)
        if (transfer) {
          edits.push({ cell: next, level: flowingWater(depth + transfer) })
          volume -= transfer
          if (!volume) return edits
        }
        queue.push(next)
      }
    }
    const shafts = new Set<string>()
    // The local flood search is intentionally short. An open, deep water column can reach capacity above it.
    for (const [x, y, z] of queue) {
      const key = `${x},${z}`
      if (shafts.has(key)) continue
      if (shafts.size === 16) break
      shafts.add(key)
      const displaced = this.displaceUp(x, y, z, required)
      if (displaced) return displaced
    }
    return null
  }

  private displaceUp(x: number, y: number, z: number, volume: number): Displacement[] | null {
    const edits: Displacement[] = []
    for (let top = y + 1; top < HEIGHT && this.passable(x, top, z); top++) {
      const depth = waterStrength(this.world.voxelAt(x, top, z))
      const transfer = Math.min(WATER_STRENGTH - depth, volume)
      if (!transfer) continue
      edits.push({ cell: [x, top, z], level: flowingWater(depth + transfer) })
      volume -= transfer
      if (!volume) return edits
    }
    return null
  }

  private amount(x: number, y: number, z: number) {
    const changed = this.world.inBounds(x, y, z) ? this.amounts.get(cellIndex(x, y, z)) : undefined
    return changed ?? waterStrength(this.world.voxelAt(x, y, z))
  }

  private passable(x: number, y: number, z: number) {
    if (y <= MIN_Y || !this.world.inBounds(x, y, z) || this.world.dock.voxel(x, y, z) !== undefined) return false
    const id = this.world.baseAt(x, y, z)
    return id === Block.Air || id === Block.Water
  }

  private queue(x: number, y: number, z: number) {
    if (this.passable(x, y, z)) this.pending.add(cellIndex(x, y, z))
  }
}
