import { Block } from './block-ids'
import { blocks, isTreeFoliage, isTreeTrunk } from '../blocks/catalog'
import { AREA, MIN_Y, SIZE, UNKNOWN, cellCoordinates, cellIndex, chunkOf, columnKey, compareCells } from './grid'
import type { Vec3 } from './grid'
import { CARDINALS, FALLING_WATER, isWater } from './water-level'
import { hashAt, seedHash } from './noise'
import { CROWN_RADIUS } from './tree-crowns'
import { torchWall } from './torch-mount'
import { torchAnchor, wallTorchDirection } from './torch-state'
import type { World } from './world'
import { isLeafLitter } from './tree-seeds'

const TICK = .10
const CHECKS_PER_TICK = 512
const MOVES_PER_TICK = 256
const CANOPY_DRIFT = .48
const CONNECTIONS: readonly Vec3[] = [...CARDINALS.map(([x, z]): Vec3 => [x, 0, z]), [0, 1, 0], [0, -1, 0]]
/** Lamps, lanterns and other glowing fixtures, which hang from a block above or hold on to one beside them. */
export const isLightFixture = (id: number) => blocks[id]?.light?.kind === 'glow'

export const canFall = (id: number) => blocks[id]?.falls ?? false
const hasSupport = (id: number) => id !== Block.Air && !isWater(id)
export const floatsOn = (block: number, below: number) =>
  blocks[block]?.floats === true && isWater(below) && below !== FALLING_WATER

export class BlockGravity {
  private readonly pending = new Set<number>()
  private readonly natural = new Set<number>()
  private readonly waiting = new Map<string, Set<number>>()
  private readonly scatterSeed: number
  private elapsed = 0

  constructor(private readonly world: World) {
    this.scatterSeed = seedHash(world.seed + ':falling-leaves')
  }

  wake(x: number, y: number, z: number) {
    this.queue(x, y, z)
    this.queue(x, y + 1, z)
    this.queue(x, y - 1, z)
    for (const [dx, dz] of CARDINALS) this.queue(x + dx, y, z + dz)
  }

  columnLoaded(cx: number, cz: number, data: Uint16Array) {
    const key = columnKey(cx, cz)
    for (const index of this.waiting.get(key) ?? []) this.schedule(index)
    this.waiting.delete(key)
    for (let address = AREA; address < data.length; address++) {
      const block = data[address]
      if (!canFall(block)) continue
      const below = data[address - AREA]
      const grounded = hasSupport(below) && !isLeafLitter(below)
      const floating = blocks[block].floats
      if (grounded && !floating) continue
      const x = cx * SIZE + address % SIZE, y = Math.floor(address / AREA)
      const z = cz * SIZE + Math.floor(address / SIZE) % SIZE
      if (floating && !floatsOn(block, this.world.voxelAt(x, y + 1, z)) &&
        (grounded || floatsOn(block, this.world.voxelAt(x, y - 1, z)))) continue
      const index = cellIndex(x, y, z)
      if (!this.pending.has(index)) this.natural.add(index)
    }
  }

  advance(dt: number, occupied?: (cell: Vec3) => boolean, moved?: (from: Vec3, to: Vec3) => void): boolean {
    if (!this.pending.size && !this.natural.size) {
      this.elapsed = 0
      return false
    }
    this.elapsed += dt
    if (this.elapsed + 1e-9 < TICK) return false
    this.elapsed = Math.max(0, this.elapsed - TICK)
    const pending: number[] = []
    // Fresh edits should still react while a newly streamed forest settles.
    for (const queue of [this.pending, this.natural]) {
      const batch: number[] = []
      for (const index of queue) {
        if (pending.length + batch.length >= CHECKS_PER_TICK) break
        batch.push(index)
      }
      pending.push(...batch.sort(compareCells))
    }
    const visited = new Set<number>()
    let movement = 0
    for (const index of pending) {
      if (movement >= MOVES_PER_TICK) break
      if (!(this.pending.delete(index) || this.natural.delete(index)) || visited.has(index)) continue
      const [x, y, z] = cellCoordinates(index)
      const block = this.world.baseAt(x, y, z)
      if (!canFall(block)) continue
      const mount = wallTorchDirection(block)
      if (mount !== undefined) {
        const [wx, wy, wz] = torchAnchor([x, y, z], mount)
        const wall = this.world.baseAt(wx, wy, wz)
        if (wall === UNKNOWN) this.waitForColumn(index, wx, wz)
        else if (!torchWall(wall) && this.world.detachWallTorch([x, y, z])) movement++
        continue
      }
      if (floatsOn(block, this.world.voxelAt(x, y + 1, z))) {
        const above: Vec3 = [x, y + 1, z]
        if (occupied?.(above)) this.schedule(index)
        else if (this.world.raiseFloatingBlock([x, y, z], above, moved)) movement++
        continue
      }
      if (this.supported(x, y - 1, z) || this.mounted(x, y, z)) continue
      const component = isLeafLitter(block) ? [[x, y, z] as Vec3] : this.unsupportedLayer(index, visited)
      if (!component.length) continue
      if (occupied && component.some(cell => occupied([cell[0], cell[1] - 1, cell[2]]))) {
        this.schedule(index)
        continue
      }
      const canopy = this.fallingCanopy(component)
      for (const from of component) {
        if (movement >= MOVES_PER_TICK) {
          this.schedule(cellIndex(...from))
          continue
        }
        const to: Vec3 = [from[0], from[1] - 1, from[2]]
        const stem = canopy?.get(cellIndex(...from))
        const drifted = stem && this.drift(from, stem, occupied, moved)
        if (!drifted && !this.world.dropBlock(from, to, moved)) continue
        movement++
      }
    }
    return movement > 0
  }

  /** Associate foliage with stacked trunks through leaf-only connections. */
  private fallingCanopy(layer: Vec3[]) {
    let canopy: Map<number, Vec3> | undefined
    for (const stem of layer) {
      const [sx, y, sz] = stem
      if (!isTreeTrunk(this.world.baseAt(...stem)) || !isTreeTrunk(this.world.baseAt(sx, y + 1, sz))) continue
      canopy ??= new Map()
      const fringe = [stem]
      for (let index = 0; index < fringe.length; index++) {
        const [x, , z] = fringe[index]
        for (const [dx, dz] of CARDINALS) {
          const leaf: Vec3 = [x + dx, y, z + dz]
          if (Math.max(Math.abs(leaf[0] - sx), Math.abs(leaf[2] - sz)) > CROWN_RADIUS ||
            !isTreeFoliage(this.world.baseAt(...leaf))) continue
          const address = cellIndex(...leaf)
          if (canopy.has(address)) continue
          canopy.set(address, stem)
          fringe.push(leaf)
        }
      }
    }
    return canopy
  }

  /** Give an unsupported canopy block a chance to drop outward from its falling trunk. */
  private drift(from: Vec3, [stemX, , stemZ]: Vec3, occupied?: (cell: Vec3) => boolean,
    moved?: (from: Vec3, to: Vec3) => void) {
    const [x, y, z] = from
    const scatter = hashAt(x, y, z, this.scatterSeed)
    if (scatter >= CANOPY_DRIFT) return false
    const first = Math.floor(scatter / CANOPY_DRIFT * CARDINALS.length)
    const distance = Math.abs(x - stemX) + Math.abs(z - stemZ)
    for (let offset = 0; offset < CARDINALS.length; offset++) {
      const [dx, dz] = CARDINALS[(first + offset) % CARDINALS.length]
      if (Math.abs(x + dx - stemX) + Math.abs(z + dz - stemZ) <= distance) continue
      const landing: Vec3 = [x + dx, y - 1, z + dz]
      if (!occupied?.(landing) && this.world.dropBlock(from, landing, moved)) return true
    }
    return false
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
        if (!this.mounted(x, y, z)) component.push([x, y, z])
      }
      for (const [dx, dy, dz] of CONNECTIONS) {
        const nx = x + dx, ny = y + dy, nz = z + dz
        if (ny < bottom || !this.world.inBounds(nx, ny, nz)) continue
        const block = this.world.baseAt(nx, ny, nz)
        if (block === UNKNOWN) {
          this.waitForColumn(index, nx, nz)
          return []
        }
        if (!canFall(block) || isLeafLitter(block) || wallTorchDirection(block) !== undefined) continue
        const address = cellIndex(nx, ny, nz)
        if (seen.has(address)) continue
        seen.add(address)
        pending.push(address)
      }
    }
    return component
  }

  private queue(x: number, y: number, z: number) {
    if (y > MIN_Y && this.world.inBounds(x, y, z) && canFall(this.world.baseAt(x, y, z))) this.schedule(cellIndex(x, y, z))
  }

  private waitForColumn(index: number, x: number, z: number) {
    const key = columnKey(chunkOf(x), chunkOf(z))
    let waiting = this.waiting.get(key)
    if (!waiting) this.waiting.set(key, waiting = new Set())
    waiting.add(index)
  }

  private schedule(index: number) {
    this.natural.delete(index)
    this.pending.add(index)
  }

  /**
   * A light fixture stays where it is while a solid block holds it: one beside it, or the one it hangs from.
   * The hold may be a block that never falls, such as dock masonry. Fixtures do not carry each other in mid-air.
   */
  private mounted(x: number, y: number, z: number): boolean {
    if (!isLightFixture(this.world.baseAt(x, y, z))) return false
    return this.bracketed(x, y, z) || this.hangs(x, y + 1, z)
  }

  /** Any solid block beside a fixture holds it, unless that block is a fixture itself. */
  private bracketed(x: number, y: number, z: number) {
    return CARDINALS.some(([dx, dz]) => {
      const holder = this.world.baseAt(x + dx, y, z + dz)
      return holder !== UNKNOWN && blocks[holder]?.solid === true && !isLightFixture(holder) && !isLeafLitter(holder)
    })
  }

  /**
   * A fixture carries the block on top of it only while it stands on a footing or holds on to a block beside
   * it. One that merely hangs carries nothing, so a lamp and a loose block above it cannot hold each other up.
   */
  private carries(x: number, y: number, z: number): boolean {
    return this.supported(x, y - 1, z) || this.bracketed(x, y, z)
  }

  /**
   * The block above a fixture holds it when it would stay without the fixture under it: it never falls, it is
   * braced by its own layer, or it is a fixture that hangs from a hold in turn.
   */
  private hangs(x: number, y: number, z: number): boolean {
    const holder = this.world.baseAt(x, y, z)
    if (holder === UNKNOWN || blocks[holder]?.solid !== true || isLeafLitter(holder)) return false
    if (isLightFixture(holder)) return this.mounted(x, y, z)
    return !canFall(holder) || !this.unsupportedLayer(cellIndex(x, y, z), new Set()).length
  }

  private supported(x: number, y: number, z: number): boolean {
    const below = this.world.baseAt(x, y, z)
    if (isLeafLitter(below)) return false
    if (isLightFixture(below)) return this.carries(x, y, z)
    return hasSupport(below) || this.world.dock.voxel(x, y, z) !== undefined ||
      floatsOn(this.world.baseAt(x, y + 1, z), this.world.voxelAt(x, y, z))
  }
}
