import { Block, blocks } from './blocks'
import { dockVoxel } from './dock'
import { AREA, SIZE, UNKNOWN, cellCoordinates, cellIndex, chunkOf, columnKey, inBounds } from './grid'
import type { Vec3 } from './grid'
import { CARDINALS } from './water-level'
import type { World } from './world'

const TICK = .10
const CHECKS_PER_TICK = 512
const MOVES_PER_TICK = 256
const CONNECTIONS: readonly Vec3[] = [...CARDINALS.map(([x, z]): Vec3 => [x, 0, z]), [0, 1, 0], [0, -1, 0]]

export const canFall = (id: number) =>
  Boolean(blocks[id]) && id !== Block.Air && id !== Block.Water && id !== Block.Base && id !== Block.Dock
const hasSupport = (id: number) => id !== Block.Air && id !== Block.Water

export class BlockGravity {
  private readonly pending = new Set<number>()
  private readonly waiting = new Map<string, Set<number>>()
  private elapsed = 0

  constructor(private readonly world: World) {}

  wake(x: number, y: number, z: number) {
    this.queue(x, y, z)
    this.queue(x, y + 1, z)
    this.queue(x, y - 1, z)
    for (const [dx, dz] of CARDINALS) this.queue(x + dx, y, z + dz)
  }

  columnLoaded(cx: number, cz: number, data: Uint16Array) {
    const key = columnKey(cx, cz)
    for (const index of this.waiting.get(key) ?? []) this.pending.add(index)
    this.waiting.delete(key)
    for (let address = AREA; address < data.length; address++) {
      if (!canFall(data[address]) || hasSupport(data[address - AREA])) continue
      this.pending.add(cellIndex(cx * SIZE + address % SIZE, Math.floor(address / AREA),
        cz * SIZE + Math.floor(address / SIZE) % SIZE))
    }
  }

  advance(dt: number, occupied?: (cell: Vec3) => boolean, moved?: (from: Vec3, to: Vec3) => void): boolean {
    if (!this.pending.size) {
      this.elapsed = 0
      return false
    }
    this.elapsed += dt
    if (this.elapsed + 1e-9 < TICK) return false
    this.elapsed = Math.max(0, this.elapsed - TICK)
    const pending: number[] = []
    for (const index of this.pending) {
      if (pending.length >= CHECKS_PER_TICK) break
      pending.push(index)
    }
    pending.sort((a, b) => a - b)
    const visited = new Set<number>()
    let movement = 0
    for (const index of pending) {
      if (movement >= MOVES_PER_TICK) break
      if (!this.pending.delete(index) || visited.has(index)) continue
      const [x, y, z] = cellCoordinates(index)
      if (!canFall(this.world.baseAt(x, y, z)) || this.supported(x, y - 1, z)) continue
      const component = this.unsupportedLayer(index, visited)
      if (!component.length) continue
      if (occupied && component.some(cell => occupied([cell[0], cell[1] - 1, cell[2]]))) {
        this.pending.add(index)
        continue
      }
      for (const from of component) {
        if (movement >= MOVES_PER_TICK) {
          this.pending.add(cellIndex(...from))
          continue
        }
        const to: Vec3 = [from[0], from[1] - 1, from[2]]
        if (!this.world.dropBlock(from, to)) continue
        movement++
        moved?.(from, to)
      }
    }
    return movement > 0
  }

  /** Trace face-connected material until a cell at the starting height has a footing. */
  private unsupportedLayer(index: number, processed: Set<number>): Vec3[] {
    const pending = [index]
    const seen = new Set(pending)
    const component: Vec3[] = []
    const bottom = cellCoordinates(index)[1]
    for (let offset = 0; offset < pending.length; offset++) {
      const id = pending[offset]
      const [x, y, z] = cellCoordinates(id)
      if (y === bottom) {
        processed.add(id)
        if (this.supported(x, y - 1, z)) return []
        component.push([x, y, z])
      }
      for (const [dx, dy, dz] of CONNECTIONS) {
        const nx = x + dx, ny = y + dy, nz = z + dz
        if (ny < bottom || !inBounds(nx, ny, nz)) continue
        const block = this.world.baseAt(nx, ny, nz)
        if (block === UNKNOWN) {
          const key = columnKey(chunkOf(nx), chunkOf(nz))
          let waiting = this.waiting.get(key)
          if (!waiting) this.waiting.set(key, waiting = new Set())
          waiting.add(index)
          return []
        }
        if (!canFall(block)) continue
        const address = cellIndex(nx, ny, nz)
        if (seen.has(address)) continue
        seen.add(address)
        pending.push(address)
      }
    }
    return component
  }

  private queue(x: number, y: number, z: number) {
    if (y > 0 && inBounds(x, y, z) && canFall(this.world.baseAt(x, y, z))) this.pending.add(cellIndex(x, y, z))
  }

  private supported(x: number, y: number, z: number) {
    return hasSupport(this.world.baseAt(x, y, z)) || dockVoxel(x, y, z) !== undefined
  }
}
