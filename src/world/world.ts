import { isChest, isTorch, blocks, isDockBlock, isTreeFoliage } from '../blocks/catalog'
import { Block } from './block-ids'
import { DockLayout } from './dock'
import { PrefabColumn } from './prefabs/prefab-column'
import { AREA, HEIGHT, MIN_Y, SIZE, UNKNOWN, cellCoordinates, cellIndex, chunkOf, columnCoordinates, columnIndex, columnKey, inBounds, insideIsland, localOf } from './grid'
import type { Vec3 } from './grid'
import { Terrain } from './terrain'
import { BlockGravity, canFall } from './block-gravity'
import { WATERLINE, oceanBlock } from './ocean'
import { WaterFlow } from './water-flow'
import { CARDINALS, MESH_NEIGHBORS, WATER_STRENGTH, flowingWater, isFlow, isWater, waterHeight, waterStrength } from './water-level'
import { deltaArray, packBlockDelta, packFlowDelta, unpackDelta } from './voxel-delta'
import type { VoxelDeltas } from './voxel-delta'
import { columnVoxel, writeColumnVoxel } from './column-voxels'
import type { ColumnVoxels } from './column-voxels'
import { ChestStorage } from '../game/chest-storage'
import type { ChestRecord } from '../game/chest-storage'
import { doorId, doorStates } from './construction'
import { decorativeBox } from './decorations'
import type { IslandWidth } from './island-size'
import type { IslandOutline } from './island-outlines'
import type { IslandBiome } from './biomes'

export { validPackedDelta } from './voxel-delta'
const emitsLight = (id: number) => isTorch(id) || blocks[id]?.glows === true
const blocksPrecipitation = (id: number) => blocks[id]?.solid || id === Block.Lava || isWater(id)

function blockLight(cell: Vec3, id: number) {
  const top = decorativeBox(id)?.[1][1]
  if (top !== undefined) return { cell, kind: 'glow' as const, height: top + .06 }
  return { cell, kind: isTorch(id) ? 'torch' as const : 'glow' as const }
}

export interface Column extends Omit<ColumnVoxels, 'data'> {
  x: number
  z: number
  revision: number
  meshed: number
  data?: Uint16Array<ArrayBuffer>
  flow?: Map<number, number>
  lights?: Map<number, number>
}

interface Delta { id: number; original?: number }

export class World {
  readonly columns = new Map<string, Column>()
  readonly terrain: Terrain
  readonly dock: DockLayout
  readonly water = new WaterFlow(this)
  readonly gravity: BlockGravity
  readonly chests: ChestStorage
  private changes = new Map<string, Map<number, Delta>>()
  private readonly placedLights = new Map<number, number>()
  private lightChanges = 0
  private liquids = new Map<string, Map<number, number>>()
  private revision = 0

  constructor(readonly id: string, readonly seed: string, deltas: Iterable<number> = [], generator?: number,
    private readonly authoritative = true, chests?: ChestRecord[], width?: IslandWidth, shape?: IslandOutline, biome?: IslandBiome) {
    this.terrain = new Terrain(seed, generator, width, shape, biome)
    this.gravity = new BlockGravity(this)
    this.dock = new DockLayout(seed, (x, z) => this.terrain.surface(x, z), this.width)
    this.readSnapshot(deltas)
    this.chests = new ChestStorage(cell => this.baseAt(...cell), chests)
  }

  get width() { return this.terrain.width }
  get min() { return -this.width / 2 }
  get max() { return this.width / 2 - 1 }
  get lightRevision() { return this.lightChanges }

  contains(x: number, z: number) { return insideIsland(x, z, this.width) }
  inBounds(x: number, y: number, z: number) { return inBounds(x, y, z, this.width) }

  private readSnapshot(deltas: Iterable<number>) {
    for (const packed of deltas) {
      const { index, id, kind } = unpackDelta(packed)
      const [x, y, z] = cellCoordinates(index)
      if (y <= MIN_Y || !this.inBounds(x, y, z)) continue
      if (kind === 'flow') this.storeFlow(x, y, z, id)
      else this.record(x, y, z, { id }, false)
    }
  }

  /** Refresh server edits while the existing chunk meshes remain visible. */
  refreshReplica(deltas: Iterable<number>) {
    if (this.authoritative) throw new Error('A local world cannot accept a server snapshot.')
    const previous = this.changes
    const previousWater = this.liquids
    this.changes = new Map()
    this.liquids = new Map()
    if (this.placedLights.size) {
      this.placedLights.clear()
      this.lightChanges++
    }
    this.readSnapshot(deltas)
    for (const [key, column] of this.columns) {
      column.flow = this.liquids.get(key)
      if (!column.data) continue
      const old = previous.get(key)
      const next = this.changes.get(key)
      const blocksChanged = !sameEntries(old, next, (a, b) => a?.id === b.id)
      for (const [index, delta] of old ?? []) {
        if (delta.original === undefined) continue
        const [x, y, z] = cellCoordinates(index)
        writeColumnVoxel({ ...column, data: column.data }, localOf(x), y, localOf(z), delta.original)
      }
      this.applyColumnDeltas(key, column, column.data)
      const waterChanged = !sameEntries(previousWater.get(key), column.flow, (a, b) => a === b)
      if (blocksChanged || waterChanged) {
        this.invalidate(column.x, column.z)
        this.invalidateNeighbors(column.x, column.z)
      }
    }
    this.onBlockDelta?.()
  }

  /** Read the sparse block edits without including the independent water simulation. */
  *blockEdits(): IterableIterator<[index: number, block: number]> {
    for (const cells of this.changes.values()) {
      for (const [index, { id }] of cells) yield [index, id]
    }
  }

  /** Supply distant construction geometry without loading chunks or saving generated blocks as edits. */
  *constructionBlocks(): IterableIterator<[index: number, block: number]> {
    yield* this.dock.constructionBlocks()
    for (const [index, block] of this.blockEdits()) {
      if (this.dock.voxel(...cellCoordinates(index)) === undefined) yield [index, block]
    }
  }

  onBlockDelta?: (index?: number, block?: number) => void

  baseAt(x: number, y: number, z: number): number {
    if (!this.inBounds(x, y, z)) return oceanBlock(y)
    const column = this.columns.get(columnKey(chunkOf(x), chunkOf(z)))
    return column?.data ? columnVoxel(column, localOf(x), y, localOf(z)) : UNKNOWN
  }

  /** Read a known edit for display purposes even before a column has been generated. */
  knownBlockAt(x: number, y: number, z: number): number {
    const block = this.baseAt(x, y, z)
    if (block !== UNKNOWN) return block
    return this.changes.get(columnKey(chunkOf(x), chunkOf(z)))?.get(cellIndex(x, y, z))?.id ?? UNKNOWN
  }

  voxelAt(x: number, y: number, z: number): number {
    if (!this.inBounds(x, y, z)) return oceanBlock(y)
    const column = this.columns.get(columnKey(chunkOf(x), chunkOf(z)))
    if (!column?.data) return UNKNOWN
    const lx = localOf(x), lz = localOf(z)
    return column.flow?.get(columnIndex(lx, y, lz)) ?? columnVoxel(column, lx, y, lz)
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

  /** Height at which outdoor precipitation meets the first roof, terrain or water surface. */
  precipitationCeiling(x: number, z: number): number {
    if (!this.contains(x, z)) return WATERLINE + 1
    const column = this.columns.get(columnKey(chunkOf(x), chunkOf(z)))
    if (!column?.data) return HEIGHT
    const lx = localOf(x), lz = localOf(z)
    const index = columnIndex(lx, 0, lz)
    let highest = MIN_Y + 1
    for (const [cy, data] of column.sections) {
      const base = cy * SIZE
      for (let row = SIZE - 1; row >= 0 && base + row + 1 > highest; row--) {
        if (!blocksPrecipitation(data[index + row * AREA])) continue
        highest = base + row + 1
        break
      }
    }
    for (let y = column.data.length / AREA - 1; y >= 0 && y + 1 > highest; y--) {
      if (blocksPrecipitation(column.data[index + y * AREA])) return y + 1
    }
    if (highest >= 0) return highest
    for (let y = -1; y >= highest; y--) {
      if (blocksPrecipitation(columnVoxel(column, lx, y, lz))) return y + 1
    }
    return highest
  }

  meshData(cx: number, cz: number): ColumnVoxels | undefined {
    const column = this.columns.get(columnKey(cx, cz))
    if (!column?.data) return
    const layer = { data: column.data.slice(), geology: column.geology, oceanFloor: column.oceanFloor?.slice(),
      sections: new Map(Array.from(column.sections, ([cy, section]) => [cy, section.slice()])) }
    for (const [index, level] of column.flow ?? []) writeColumnVoxel(layer, ...columnCoordinates(index), level)
    return layer
  }

  *loadedLightBlocks(): IterableIterator<{ cell: Vec3; kind: 'torch' | 'glow'; height?: number }> {
    for (const column of this.columns.values()) {
      for (const [index, id] of column.lights ?? []) {
        const [lx, y, lz] = columnCoordinates(index)
        yield blockLight([column.x * SIZE + lx, y, column.z * SIZE + lz], id)
      }
    }
  }

  *islandLightBlocks() {
    for (const [index, id] of this.placedLights) yield blockLight(cellCoordinates(index), id)
    for (const cell of this.dock.torchCells()) {
      if (this.inBounds(...cell)) yield blockLight(cell, Block.DockTorch)
    }
  }

  torchesNear([x, y, z]: Vec3, radius: number): Vec3[] {
    const result: Vec3[] = []
    for (const { cell, kind } of this.loadedLightBlocks()) {
      const [tx, ty, tz] = cell
      if (kind === 'torch' && (tx + .5 - x) ** 2 + (ty + .5 - y) ** 2 + (tz + .5 - z) ** 2 <= radius ** 2) result.push(cell)
    }
    return result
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
    if (y <= MIN_Y || !this.inBounds(x, y, z) || this.dock.voxel(x, y, z) !== undefined || (level !== Block.Air && !isFlow(level))) return false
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
    if (!this.inBounds(x, y, z) || y === MIN_Y || this.dock.voxel(x, y, z) !== undefined || (level !== Block.Air && !isFlow(level))) return
    if (this.baseAt(x, y, z) === UNKNOWN) this.storeFlow(x, y, z, level)
    else this.writeFlow(x, y, z, level)
  }

  onEdit?: (x: number, y: number, z: number, id: number, falling?: true, driftFrom?: Vec3) => void
  onFlow?: (x: number, y: number, z: number, level: number) => void

  set(x: number, y: number, z: number, id: number, falling?: true, driftFrom?: Vec3): boolean {
    if (!this.inBounds(x, y, z) || y === MIN_Y || this.dock.voxel(x, y, z) !== undefined) return false
    const old = this.baseAt(x, y, z)
    if (!blocks[id] || old === UNKNOWN || old === Block.Base || id === Block.Base || isDockBlock(id)) return false
    if (isChest(old) && old !== id && !falling && this.chests.hasItems([x, y, z])) return false
    if (old === id) {
      if (id === Block.Air) return this.writeFlow(x, y, z, Block.Air)
      if (id === Block.Water && waterStrength(this.voxelAt(x, y, z)) < WATER_STRENGTH) {
        return this.writeFlow(x, y, z, flowingWater(WATER_STRENGTH))
      }
      return false
    }
    const volume = waterStrength(this.voxelAt(x, y, z))
    const displaced = this.authoritative && !falling && (canFall(id) || id === Block.Lava) && volume
      ? this.water.makeRoom([x, y, z], volume) : []
    if (!displaced) return false
    const cx = chunkOf(x)
    const cz = chunkOf(z)
    const lx = localOf(x)
    const lz = localOf(z)
    const column = this.columns.get(columnKey(cx, cz))!
    const address = columnIndex(lx, y, lz)
    writeColumnVoxel({ ...column, data: column.data! }, lx, y, lz, id)
    if (emitsLight(id)) (column.lights ??= new Map()).set(address, id)
    else if (emitsLight(old)) column.lights?.delete(address)
    this.storeFlow(x, y, z, undefined)
    const original = this.changes.get(columnKey(cx, cz))?.get(cellIndex(x, y, z))?.original ?? old
    this.record(x, y, z, { id, original })
    this.invalidateAt(cx, cz, lx, lz)
    if (this.authoritative) {
      this.water.wake(x, y, z)
      this.water.wake(x, y + 1, z)
      this.gravity.wake(x, y, z)
    }
    this.onEdit?.(x, y, z, id, falling, driftFrom)
    for (const { cell, level } of displaced) this.writeFlow(...cell, level)
    return true
  }

  dropBlock(from: Vec3, to: Vec3, moved?: (from: Vec3, to: Vec3) => void) {
    if (to[1] !== from[1] - 1 || !this.inBounds(...to) || this.dock.voxel(...to) !== undefined) return false
    const block = this.baseAt(...from)
    const below = this.baseAt(...to)
    if (!canFall(block) || to[1] === MIN_Y || (below !== Block.Air && below !== Block.Water)) return false
    const sideways = Math.abs(to[0] - from[0]) + Math.abs(to[2] - from[2])
    if (sideways && (sideways !== 1 || !isTreeFoliage(block) || this.voxelAt(...to) !== Block.Air ||
      this.voxelAt(to[0], from[1], to[2]) !== Block.Air || this.dock.voxel(to[0], from[1], to[2]) !== undefined)) return false
    const displaced = waterStrength(this.voxelAt(...to))
    const door = doorStates[block]
    const above: Vec3 = [from[0], from[1] + 1, from[2]]
    const upper = door && !door.upper ? doorId(door.kind, door.facing, door.open, true) : undefined
    const paired = upper !== undefined && this.baseAt(...above) === upper
    if (paired) {
      this.set(...above, Block.Air, true)
      this.set(...from, upper, true)
    } else {
      this.set(...from, Block.Air, true)
    }
    if (isChest(block)) this.chests.relocate(from, to)
    this.set(...to, block, true, sideways ? from : undefined)
    if (displaced) this.writeFlow(...(paired ? above : from), flowingWater(displaced))
    moved?.(from, to)
    if (paired) moved?.(above, from)
    return true
  }

  /** Record a confirmed server edit even when its column has not streamed in. */
  applyRemote(x: number, y: number, z: number, id: number) {
    if (!this.inBounds(x, y, z) || y === MIN_Y || id === Block.Base || isDockBlock(id) ||
      this.dock.voxel(x, y, z) !== undefined || !blocks[id]) return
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
    const geology = { ...this.terrain.geology, x: cx * SIZE, z: cz * SIZE }
    const column: Column = { x: cx, z: cz, revision: ++this.revision, meshed: -1, sections: new Map(), geology }
    this.columns.set(key, column)
    return column
  }

  acceptData(cx: number, cz: number, revision: number, data: Uint16Array<ArrayBuffer>): boolean {
    const key = columnKey(cx, cz)
    const column = this.columns.get(key)
    if (!column || column.revision !== revision || column.data) return false
    column.oceanFloor = this.terrain.underwaterFloors(cx, cz, data)
    new PrefabColumn(data, cx, cz).place(this.dock)
    column.data = data
    this.applyColumnDeltas(key, column, data)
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

  private applyColumnDeltas(key: string, column: Column, surface: ColumnVoxels['data']) {
    const layer = { ...column, data: surface }
    const { x: cx, z: cz } = column
    for (const [index, delta] of this.changes.get(key) ?? []) {
      const [x, y, z] = cellCoordinates(index)
      if (this.dock.voxel(x, y, z) !== undefined) continue
      const lx = localOf(x), lz = localOf(z)
      delta.original = columnVoxel(layer, lx, y, lz)
      writeColumnVoxel(layer, lx, y, lz, delta.id)
      if (delta.id === delta.original) this.record(x, y, z, delta)
    }
    column.lights = undefined
    for (const [cy, data] of [[0, layer.data] as const, ...layer.sections]) {
      const start = cy * SIZE ** 3
      for (let index = 0; index < data.length; index++) {
        if (emitsLight(data[index])) (column.lights ??= new Map()).set(start + index, data[index])
      }
    }
    column.flow = this.liquids.get(key)
    for (const [address, level] of column.flow ?? []) {
      const [lx, y, lz] = columnCoordinates(address)
      const block = columnVoxel(layer, lx, y, lz)
      const x = cx * SIZE + lx
      const z = cz * SIZE + lz
      if (this.dock.voxel(x, y, z) !== undefined || (block !== Block.Air && block !== Block.Water) ||
        (block === Block.Air && level === Block.Air) ||
        (block === Block.Water && level === flowingWater(WATER_STRENGTH))) {
        column.flow?.delete(address)
        if (!column.flow?.size) this.liquids.delete(key)
      } else if (this.authoritative) {
        this.water.wake(x, y, z)
      }
    }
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

  snapshot(): VoxelDeltas {
    const packed: number[] = []
    for (const delta of this.changes.values()) {
      for (const [index, cell] of delta) {
        packed.push(packBlockDelta(index, cell.id))
      }
    }
    for (const [key, flow] of this.liquids) {
      const [cx, cz] = key.split(',').map(Number)
      for (const [address, level] of flow) {
        const [lx, y, lz] = columnCoordinates(address)
        packed.push(packFlowDelta(cellIndex(cx * SIZE + lx, y, cz * SIZE + lz), level))
      }
    }
    return deltaArray(packed)
  }

  private record(x: number, y: number, z: number, value: Delta, notify = true) {
    const key = columnKey(chunkOf(x), chunkOf(z))
    const address = cellIndex(x, y, z)
    if (value.id !== value.original && emitsLight(value.id) && this.dock.voxel(x, y, z) === undefined) {
      if (this.placedLights.get(address) !== value.id) {
        this.placedLights.set(address, value.id)
        this.lightChanges++
      }
    } else if (this.placedLights.delete(address)) this.lightChanges++
    const delta = this.changes.get(key) ?? new Map<number, Delta>()
    const before = delta.get(address)?.id
    if (value.id === value.original) delta.delete(address)
    else delta.set(address, value)
    if (delta.size) this.changes.set(key, delta)
    else this.changes.delete(key)
    const after = delta.get(address)?.id
    if (notify && before !== after) this.onBlockDelta?.(address, after)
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
        const [x, y, z] = columnCoordinates(address)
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

function sameEntries<T>(a: Map<number, T> | undefined, b: Map<number, T> | undefined,
  equal: (left: T | undefined, right: T) => boolean) {
  if ((a?.size ?? 0) !== (b?.size ?? 0)) return false
  for (const [key, value] of b ?? []) if (!equal(a?.get(key), value)) return false
  return true
}
