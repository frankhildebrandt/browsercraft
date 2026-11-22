import { Block, blocks } from './blocks'
import { dockVoxel, stampDock } from './dock'
import { HEIGHT, SIZE, UNKNOWN, cellCoordinates, cellIndex, chunkOf, columnIndex, columnKey, inBounds, localOf } from './grid'
import type { Vec3 } from './grid'
import { Terrain } from './terrain'
import { BlockGravity, canFall } from './block-gravity'
import { oceanBlock } from './ocean'
import { WaterFlow } from './water-flow'
import { CARDINALS, MESH_NEIGHBORS, WATER_STRENGTH, flowingWater, isFlow, isWater, waterHeight, waterStrength } from './water-level'

const FLOW_FLAG = 0x80000000

export interface Column {
  x: number
  z: number
  revision: number
  meshed: number
  data?: Uint16Array<ArrayBuffer>
  flow?: Map<number, number>
}

interface Delta { id: number; original?: number }

export class World {
  readonly columns = new Map<string, Column>()
  readonly terrain: Terrain
  readonly water = new WaterFlow(this)
  readonly gravity = new BlockGravity(this)
  private readonly changes = new Map<string, Map<number, Delta>>()
  private readonly liquids = new Map<string, Map<number, number>>()
  private revision = 0

  constructor(readonly id: string, readonly seed: string, deltas: Uint32Array = new Uint32Array(), generator?: number,
    private readonly authoritative = true) {
    this.terrain = new Terrain(seed, generator)
    for (const packed of deltas) {
      if (packed >= FLOW_FLAG) {
        const [x, y, z] = cellCoordinates((packed - FLOW_FLAG) >>> 8)
        this.storeFlow(x, y, z, packed & 255)
        continue
      }
      const [x, y, z] = cellCoordinates(packed >>> 4)
      this.record(x, y, z, { id: packed & 15 })
    }
  }

  baseAt(x: number, y: number, z: number): number {
    if (!inBounds(x, y, z)) return oceanBlock(y)
    const data = this.columns.get(columnKey(chunkOf(x), chunkOf(z)))?.data
    return data?.[columnIndex(localOf(x), y, localOf(z))] ?? UNKNOWN
  }

  voxelAt(x: number, y: number, z: number): number {
    if (!inBounds(x, y, z)) return oceanBlock(y)
    const column = this.columns.get(columnKey(chunkOf(x), chunkOf(z)))
    const index = columnIndex(localOf(x), y, localOf(z))
    return column?.flow?.get(index) ?? column?.data?.[index] ?? UNKNOWN
  }

  read = (x: number, y: number, z: number): number => {
    const voxel = this.voxelAt(x, y, z)
    return isWater(voxel) ? Block.Water : voxel
  }

  submerged = (x: number, y: number, z: number): boolean => {
    const bx = Math.floor(x)
    const by = Math.floor(y)
    const bz = Math.floor(z)
    const voxel = this.voxelAt(bx, by, bz)
    return isWater(voxel) && (y - by < waterHeight(voxel) || isWater(this.voxelAt(bx, by + 1, bz)))
  }

  meshData(cx: number, cz: number): Uint16Array<ArrayBuffer> | undefined {
    const column = this.columns.get(columnKey(cx, cz))
    const data = column?.data?.slice()
    if (data) for (const [index, level] of column?.flow ?? []) data[index] = level
    return data
  }

  private storeFlow(x: number, y: number, z: number, level: number | undefined) {
    const key = columnKey(chunkOf(x), chunkOf(z))
    const address = columnIndex(localOf(x), y, localOf(z))
    let flow = this.liquids.get(key)
    if (level === undefined) {
      flow?.delete(address)
      if (!flow?.size) this.liquids.delete(key)
    } else {
      if (!flow) this.liquids.set(key, flow = new Map())
      flow.set(address, level)
    }
    const column = this.columns.get(key)
    if (column) column.flow = flow?.size ? flow : undefined
  }

  writeFlow(x: number, y: number, z: number, level: number): boolean {
    if (y <= 0 || !inBounds(x, y, z) || dockVoxel(x, y, z) !== undefined || (level !== Block.Air && !isFlow(level))) return false
    const base = this.baseAt(x, y, z)
    if (base !== Block.Air && base !== Block.Water) return false
    const voxel = base === Block.Water && level === flowingWater(WATER_STRENGTH) ? Block.Water : level
    if (this.voxelAt(x, y, z) === voxel) return false
    this.storeFlow(x, y, z, voxel === base ? undefined : voxel)
    this.invalidateAt(chunkOf(x), chunkOf(z), localOf(x), localOf(z))
    if (this.authoritative) this.water.wake(x, y, z)
    this.onFlow?.(x, y, z, level)
    return true
  }

  applyFlow(x: number, y: number, z: number, level: number) {
    if (!inBounds(x, y, z) || y === 0 || dockVoxel(x, y, z) !== undefined || (level !== Block.Air && !isFlow(level))) return
    if (this.baseAt(x, y, z) === UNKNOWN) this.storeFlow(x, y, z, level)
    else this.writeFlow(x, y, z, level)
  }

  onEdit?: (x: number, y: number, z: number, id: number, falling?: true) => void
  onFlow?: (x: number, y: number, z: number, level: number) => void

  set(x: number, y: number, z: number, id: number, falling?: true): boolean {
    if (!inBounds(x, y, z) || y === 0 || dockVoxel(x, y, z) !== undefined) return false
    const old = this.baseAt(x, y, z)
    if (!blocks[id] || old === UNKNOWN || old === Block.Base || id === Block.Base || id === Block.Dock) return false
    if (old === id) {
      if (id === Block.Air) return this.writeFlow(x, y, z, Block.Air)
      if (id === Block.Water && waterStrength(this.voxelAt(x, y, z)) < WATER_STRENGTH) {
        return this.writeFlow(x, y, z, flowingWater(WATER_STRENGTH))
      }
      return false
    }
    const volume = waterStrength(this.voxelAt(x, y, z))
    const displaced = this.authoritative && !falling && canFall(id) && volume ? this.water.makeRoom([x, y, z], volume) : []
    if (!displaced) return false
    const cx = chunkOf(x)
    const cz = chunkOf(z)
    const lx = localOf(x)
    const lz = localOf(z)
    const column = this.columns.get(columnKey(cx, cz))!
    const address = columnIndex(lx, y, lz)
    column.data![address] = id
    this.storeFlow(x, y, z, undefined)
    const original = this.changes.get(columnKey(cx, cz))?.get(cellIndex(x, y, z))?.original ?? old
    this.record(x, y, z, { id, original })
    this.invalidateAt(cx, cz, lx, lz)
    if (this.authoritative) {
      this.water.wake(x, y, z)
      this.water.wake(x, y + 1, z)
      this.gravity.wake(x, y, z)
    }
    this.onEdit?.(x, y, z, id, falling)
    for (const { cell, level } of displaced) this.writeFlow(...cell, level)
    return true
  }

  dropBlock(from: Vec3, to: Vec3) {
    if (dockVoxel(...to) !== undefined) return false
    const block = this.baseAt(...from)
    const below = this.baseAt(...to)
    if (!canFall(block) || to[1] === 0 || (below !== Block.Air && below !== Block.Water)) return false
    const displaced = waterStrength(this.voxelAt(...to))
    this.set(...from, Block.Air, true)
    this.set(...to, block, true)
    if (displaced) this.writeFlow(...from, flowingWater(displaced))
    return true
  }

  /** Record a confirmed server edit even when its column has not streamed in. */
  applyRemote(x: number, y: number, z: number, id: number) {
    if (!inBounds(x, y, z) || y === 0 || id === Block.Base || id === Block.Dock ||
      dockVoxel(x, y, z) !== undefined || !blocks[id]) return
    if (this.baseAt(x, y, z) === UNKNOWN) {
      this.record(x, y, z, { id })
      this.storeFlow(x, y, z, undefined)
    }
    else this.set(x, y, z, id)
  }

  request(cx: number, cz: number): Column {
    const key = columnKey(cx, cz)
    const existing = this.columns.get(key)
    if (existing) return existing
    const column = { x: cx, z: cz, revision: ++this.revision, meshed: -1 }
    this.columns.set(key, column)
    return column
  }

  acceptData(cx: number, cz: number, revision: number, data: Uint16Array<ArrayBuffer>): boolean {
    const key = columnKey(cx, cz)
    const column = this.columns.get(key)
    if (!column || column.revision !== revision || column.data) return false
    stampDock(data, cx, cz)
    for (const [index, delta] of this.changes.get(key) ?? []) {
      const [x, y, z] = cellCoordinates(index)
      if (dockVoxel(x, y, z) !== undefined) continue
      const address = columnIndex(localOf(x), y, localOf(z))
      delta.original = data[address]
      data[address] = delta.id
      if (delta.id === delta.original) this.record(x, y, z, delta)
    }
    column.data = data
    column.flow = this.liquids.get(key)
    for (const [address, level] of column.flow ?? []) {
      const block = data[address]
      const x = cx * SIZE + address % SIZE
      const y = Math.floor(address / (SIZE * SIZE))
      const z = cz * SIZE + Math.floor(address / SIZE) % SIZE
      if (dockVoxel(x, y, z) !== undefined || (block !== Block.Air && block !== Block.Water) ||
        (block === Block.Air && level === Block.Air) ||
        (block === Block.Water && level === flowingWater(WATER_STRENGTH))) {
        column.flow?.delete(address)
        if (!column.flow?.size) this.liquids.delete(key)
      } else if (this.authoritative) {
        this.water.wake(x, y, z)
      }
    }
    if (this.authoritative) {
      for (const index of this.changes.get(key)?.keys() ?? []) {
        const [x, y, z] = cellCoordinates(index)
        this.water.wake(x, y, z)
        this.water.wake(x, y + 1, z)
        this.gravity.wake(x, y, z)
      }
      this.wakeSeams(cx, cz)
      this.gravity.columnLoaded(cx, cz, data)
    }
    this.invalidateNeighbors(cx, cz)
    return true
  }

  acceptMesh(cx: number, cz: number, revision: number): boolean {
    const column = this.columns.get(columnKey(cx, cz))
    if (!column?.data || column.revision !== revision) return false
    column.meshed = revision
    return true
  }

  remove(cx: number, cz: number) {
    const key = columnKey(cx, cz)
    const hadData = Boolean(this.columns.get(key)?.data)
    this.columns.delete(key)
    if (hadData) this.invalidateNeighbors(cx, cz)
  }

  snapshot(): Uint32Array<ArrayBuffer> {
    const count = [...this.changes.values(), ...this.liquids.values()].reduce((sum, delta) => sum + delta.size, 0)
    const packed = new Uint32Array(count)
    let offset = 0
    for (const delta of this.changes.values()) {
      for (const [index, cell] of delta) packed[offset++] = index * 16 + cell.id
    }
    for (const [key, flow] of this.liquids) {
      const [cx, cz] = key.split(',').map(Number)
      for (const [address, level] of flow) {
        const index = cellIndex(cx * SIZE + address % SIZE, Math.floor(address / (SIZE * SIZE)),
          cz * SIZE + Math.floor(address / SIZE) % SIZE)
        packed[offset++] = FLOW_FLAG + index * 256 + level
      }
    }
    return packed
  }

  private record(x: number, y: number, z: number, value: Delta) {
    const key = columnKey(chunkOf(x), chunkOf(z))
    const address = cellIndex(x, y, z)
    const delta = this.changes.get(key) ?? new Map<number, Delta>()
    if (value.id === value.original) delta.delete(address)
    else delta.set(address, value)
    if (delta.size) this.changes.set(key, delta)
    else this.changes.delete(key)
  }

  private invalidate(cx: number, cz: number) {
    const column = this.columns.get(columnKey(cx, cz))
    if (column?.data) column.revision = ++this.revision
  }

  private invalidateAt(cx: number, cz: number, lx: number, lz: number) {
    this.invalidate(cx, cz)
    const dx = lx === 0 ? -1 : lx === SIZE - 1 ? 1 : 0
    const dz = lz === 0 ? -1 : lz === SIZE - 1 ? 1 : 0
    if (dx) this.invalidate(cx + dx, cz)
    if (dz) this.invalidate(cx, cz + dz)
    if (dx && dz) this.invalidate(cx + dx, cz + dz)
  }

  private invalidateNeighbors(cx: number, cz: number) {
    for (const [dx, dz] of MESH_NEIGHBORS) this.invalidate(cx + dx, cz + dz)
  }

  private wakeSeams(cx: number, cz: number) {
    for (const [dx, dz] of CARDINALS) {
      const neighbor = this.columns.get(columnKey(cx + dx, cz + dz))
      for (const address of neighbor?.flow?.keys() ?? []) {
        const x = address % SIZE
        const y = Math.floor(address / (SIZE * SIZE))
        const z = Math.floor(address / SIZE) % SIZE
        if (dx && x !== (dx < 0 ? SIZE - 1 : 0)) continue
        if (dz && z !== (dz < 0 ? SIZE - 1 : 0)) continue
        this.water.wake((cx + dx) * SIZE + x, y, (cz + dz) * SIZE + z)
      }
      for (const [index, change] of this.changes.get(columnKey(cx + dx, cz + dz)) ?? []) {
        if (change.id !== Block.Water && change.id !== Block.Air) continue
        const [x, y, z] = cellCoordinates(index)
        if (dx && localOf(x) !== (dx < 0 ? SIZE - 1 : 0)) continue
        if (dz && localOf(z) !== (dz < 0 ? SIZE - 1 : 0)) continue
        this.water.wake(x, y, z)
      }
    }
  }
}

export function validPackedDelta(packed: number): boolean {
  const flow = packed >= FLOW_FLAG
  const [x, y, z] = cellCoordinates(flow ? (packed - FLOW_FLAG) >>> 8 : packed >>> 4)
  if (flow) return y > 0 && inBounds(x, y, z) && ((packed & 255) === Block.Air || isFlow(packed & 255))
  const id = packed & 15
  return y > 0 && y < HEIGHT && inBounds(x, y, z) && Boolean(blocks[id]) && id !== Block.Base
}
