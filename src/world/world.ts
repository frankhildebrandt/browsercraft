import { ConstructionLayout } from './construction-layout'
import { bedPartner } from './bed'
import { isChest, blocks, isDockBlock, isTreeFoliage } from '../blocks/catalog'
import { Block } from './block-ids'
import type { DockLayout } from './dock'
import { PrefabColumn } from './prefabs/prefab-column'
import { HEIGHT, MIN_Y, SIZE, UNKNOWN, cellCoordinates, cellIndex, chunkOf, columnCoordinates, columnIndex, columnKey, inBounds, insideIsland, localOf, sameCell } from './grid'
import type { BlockReader, Vec3 } from './grid'
import { Terrain } from './terrain'
import { BlockGravity, canFall, floatsOn } from './block-gravity'
import type { BlockChange, BlockTransition, BlockWrite } from './block-change'
import { WATERLINE, oceanBlock } from './ocean'
import { WaterFlow } from './water-flow'
import { LavaFlow } from './lava-flow'
import { cooledLava, isLava } from './lava-level'
import { CARDINALS, MESH_NEIGHBORS, RIVER_WATER, WATER_STRENGTH, flowingWater, isFlow, isWater, mobileWaterStrength, waterStrength } from './water-level'
import { waterSurfaceAt } from './water-surface'
import { ColumnSkylight, oceanSkylight, unloadedSkylight } from './skylight'
import type { SkyColumn } from './skylight'
import { CAVE_LIGHT_REACH } from './cave-daylight'
import { deltaArray, packBlockDelta, packFlowDelta, unpackDelta } from './voxel-delta'
import type { VoxelDeltas } from './voxel-delta'
import { columnVoxel, usedSurfaceVoxels, writeColumnVoxel } from './column-voxels'
import type { ColumnVoxels } from './column-voxels'
import { ChestStorage } from '../game/chest-storage'
import type { ChestRecord } from '../game/chest-storage'
import { initialPrefabChests } from '../game/prefab-chests'
import { generatedConstructions, IslandSurvey, type IslandSurveyData } from './island-survey'
import { doorId, doorStates } from './construction'
import type { IslandWidth } from './island-size'
import type { IslandOutline } from './island-outlines'
import type { WorldBiome } from './biomes'
import { torchMount } from './torch-mount'
import { wallTorchDirection } from './torch-state'
import { floodedReefOrnament } from './reef-water'
import { hashAt, seedHash } from './noise'
import { TreeGrowth } from './tree-growth'
import { combinedLeafLitter, isLeafLitter, saplings, seedForLeaves } from './tree-seeds'
import { leafLanding } from './leaf-landing'
import { planterOffset } from './potted-plants'
import { PrecipitationSurface } from './precipitation-surface'
import type { FireSource } from '../game/fire'

export { validPackedDelta } from './voxel-delta'
const emitsLight = (id: number) => Boolean(blocks[id]?.light)
const noConstructions = new ConstructionLayout()
const noCableways = [] as const
const revealRiver = (block: number, original: number | undefined) =>
  original === RIVER_WATER && (block === Block.Air || block === Block.Water) ? RIVER_WATER : block

function blockLight(cell: Vec3, id: number, read?: BlockReader): FireSource {
  const block = blocks[id]
  const light = block.light!
  const source = { cell, kind: light.kind, light }
  const flame = block.mountedModel?.(torchMount(id, cell, read)).flame
  if (flame) return { ...source, flame }
  const offset = read ? planterOffset(id, ...cell, read) : 0
  if (block.box && light.surfaceOffset !== undefined) return { ...source, height: block.box[1][1] + light.surfaceOffset + offset }
  if (offset) return { ...source, height: light.height + offset }
  return source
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
interface SkyProfiles { revision: number; light: ColumnSkylight; cells: Map<number, SkyColumn> }
interface BlockConsequences {
  chestMove?: { from: Vec3; to: Vec3 }
  water?: readonly { cell: Vec3; level: number }[]
}

export class World {
  readonly columns = new Map<string, Column>()
  private lastColumn?: Column
  readonly terrain: Terrain
  readonly dock: DockLayout
  readonly water = new WaterFlow(this)
  readonly lava = new LavaFlow(this)
  readonly gravity: BlockGravity
  readonly growth: TreeGrowth
  readonly chests: ChestStorage
  private changes = new Map<string, Map<number, Delta>>()
  private readonly placedLights = new Map<number, number>()
  private prefabBlocks?: ConstructionLayout
  private survey?: IslandSurvey
  private surveyPending = false
  private prefabLights?: Map<number, number>
  private lightChanges = 0
  private liquids = new Map<string, Map<number, number>>()
  private revision = 0
  private readonly weatherSurface = new PrecipitationSurface()
  private readonly skyProfiles = new WeakMap<Column, SkyProfiles>()
  private readonly leafSeed: number

  constructor(readonly id: string, readonly seed: string, deltas: Iterable<number> = [], generator?: number,
    private readonly authoritative = true, chests?: ChestRecord[], width?: IslandWidth, shape?: IslandOutline, biome?: WorldBiome, depth = width) {
    this.terrain = new Terrain(seed, generator, width, shape, biome, depth)
    this.gravity = new BlockGravity(this)
    this.growth = new TreeGrowth(this)
    this.leafSeed = seedHash(seed + ':tree-seeds')
    this.dock = this.terrain.dock
    this.readSnapshot(deltas)
    this.chests = new ChestStorage(cell => this.baseAt(...cell), chests, authoritative ? () => {
      const present = (cell: Vec3) => {
        const block = this.knownBlockAt(...cell)
        return block === UNKNOWN || isChest(block)
      }
      return this.survey ? this.survey.chests.filter(([index]) => present(cellCoordinates(index))) : initialPrefabChests(this.terrain, present)
    } : undefined)
  }

  get width() { return this.terrain.width }
  get depth() { return this.terrain.depth }
  get min() { return this.terrain.minX }
  get max() { return this.terrain.maxX }
  get voxelRevision() { return this.revision }
  get lightRevision() { return this.lightChanges }

  contains(x: number, z: number) { return insideIsland(x, z, this.width, this.depth) }
  inBounds(x: number, y: number, z: number) { return inBounds(x, y, z, this.width, this.depth) }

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
    if (this.prefabLights?.size) this.lightChanges++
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
    yield* this.generatedPrefabBlocks()
    for (const [index, block] of this.blockEdits()) {
      if (this.dock.voxel(...cellCoordinates(index)) === undefined) yield [index, block]
    }
  }

  generatedConstructionAt(index: number) { return this.generatedPrefabBlocks().get(index) }

  get needsSurvey() { return !this.survey }
  get cableways() { return this.surveyPending ? noCableways : this.terrain.cableways }
  expectSurvey() { this.surveyPending = this.needsSurvey }
  cancelSurvey() { this.surveyPending = false }

  installSurvey(data: IslandSurveyData) {
    this.terrain.installCableways(data.cableways)
    this.survey = new IslandSurvey(data)
    this.cancelSurvey()
    this.prefabBlocks = this.prefabLights = undefined
    this.lightChanges++
  }

  get prefabCount() { return this.survey?.landmarks.length ?? (this.surveyPending ? 0 : this.terrain.prefabs.length) }
  get caveEntrances() { return this.survey?.entrances ?? (this.surveyPending ? [] : this.terrain.caveEntrances) }

  prefabAt(position: Vec3) {
    if (this.survey) return this.survey.prefabAt(position)
    if (!this.surveyPending) return this.terrain.prefabAt(position)
  }

  nearbyPrefabs(x: number, z: number, reach: number) {
    return this.survey?.nearbyPrefabs(x, z, reach) ?? (this.surveyPending ? [] : this.terrain.nearbyPrefabs(x, z, reach))
  }

  trailDirections(at: Vec3) {
    if (this.survey) return this.survey.signs.get(cellIndex(...at))
    if (!this.surveyPending) return this.terrain.trailDirections(at)
  }

  overviewSurface(x: number, z: number) {
    if (this.survey) return this.survey.surface(this.terrain, x, z)
    return this.surveyPending ? this.terrain.sampleSurveyedSurface(x, z) : this.terrain.sampleSurface(x, z)
  }

  generatedPrefabBlocks() {
    if (this.survey) return this.survey.constructions
    if (this.surveyPending) return noConstructions
    return this.prefabBlocks ??= generatedConstructions(this.terrain)
  }

  onBlockDelta?: (index?: number, block?: number) => void

  baseAt(x: number, y: number, z: number): number {
    if (!this.inBounds(x, y, z)) return this.terrain.moon ? Block.Base : oceanBlock(y)
    const column = this.columnAt(chunkOf(x), chunkOf(z))
    return column?.data ? columnVoxel(column, localOf(x), y, localOf(z)) : UNKNOWN
  }

  /** Only excavated banks and beds draw water from a loaded river face. */
  riverFeeds(x: number, y: number, z: number): boolean {
    const changes = this.changes.get(columnKey(chunkOf(x), chunkOf(z)))
    const edit = changes?.get(cellIndex(x, y, z))
    if (edit?.id !== Block.Air || edit.original === undefined || !blocks[edit.original]?.solid) return false
    return this.baseAt(x, y + 1, z) === RIVER_WATER ||
      CARDINALS.some(([dx, dz]) => this.baseAt(x + dx, y, z + dz) === RIVER_WATER)
  }

  /** Read a known edit for display purposes even before a column has been generated. */
  knownBlockAt(x: number, y: number, z: number): number {
    const block = this.baseAt(x, y, z)
    if (block !== UNKNOWN) return block
    return this.changes.get(columnKey(chunkOf(x), chunkOf(z)))?.get(cellIndex(x, y, z))?.id ?? UNKNOWN
  }

  private readonly knownConstructionAt = (x: number, y: number, z: number) => {
    const block = this.knownBlockAt(x, y, z)
    return block === UNKNOWN ? this.generatedConstructionAt(cellIndex(x, y, z)) ?? UNKNOWN : block
  }

  voxelAt = (x: number, y: number, z: number): number => {
    if (!this.inBounds(x, y, z)) return this.terrain.moon ? Block.Base : oceanBlock(y)
    const column = this.columnAt(chunkOf(x), chunkOf(z))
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
    return floodedReefOrnament(voxel, this.voxelAt, bx, by, bz) ||
      isWater(voxel) && (isWater(this.voxelAt(bx, by + 1, bz)) ||
      y - by < waterSurfaceAt(this.voxelAt, x, by, z))
  }

  skyColumn = (x: number, z: number) => {
    if (!this.contains(x, z)) return oceanSkylight
    const column = this.columnAt(chunkOf(x), chunkOf(z))
    if (!column?.data) return unloadedSkylight
    let profile = this.skyProfiles.get(column)
    if (!profile || profile.revision !== column.revision) {
      profile = { revision: column.revision, light: new ColumnSkylight({ ...column, data: column.data }, column.flow), cells: new Map() }
      this.skyProfiles.set(column, profile)
    }
    const lx = localOf(x), lz = localOf(z)
    const index = columnIndex(lx, 0, lz)
    const cached = profile.cells.get(index)
    if (cached) return cached
    const light = profile.light.at(lx, lz)
    profile.cells.set(index, light)
    return light
  }

  /** Height at which outdoor precipitation meets the first roof, terrain or water surface. */
  precipitationCeiling(x: number, z: number): number {
    if (!this.contains(x, z)) return WATERLINE + 1
    const column = this.columnAt(chunkOf(x), chunkOf(z))
    if (!column?.data) return HEIGHT
    return this.weatherSurface.ceiling(column, column.data, localOf(x), localOf(z))
  }

  meshData(cx: number, cz: number): ColumnVoxels | undefined {
    const column = this.columns.get(columnKey(cx, cz))
    if (!column?.data) return
    const layer = { data: column.data.slice(), geology: column.geology, oceanFloor: column.oceanFloor?.slice(),
      sections: new Map(Array.from(column.sections, ([cy, section]) => [cy, section.slice()])) }
    for (const [index, level] of column.flow ?? []) writeColumnVoxel(layer, ...columnCoordinates(index), level)
    return layer
  }

  *loadedLightBlocks(): IterableIterator<ReturnType<typeof blockLight>> {
    for (const column of this.columns.values()) {
      for (const [index, id] of column.lights ?? []) {
        const [lx, y, lz] = columnCoordinates(index)
        yield blockLight([column.x * SIZE + lx, y, column.z * SIZE + lz], id, this.read)
      }
    }
  }

  *islandLightBlocks() {
    for (const [index, id] of this.placedLights) {
      yield blockLight(cellCoordinates(index), id, blocks[id].rootsOnPlanter ? this.knownConstructionAt : undefined)
    }
    if (!this.prefabLights && !this.surveyPending) {
      this.prefabLights = new Map()
      for (const [index, id] of this.generatedPrefabBlocks().cells(emitsLight)) {
        this.prefabLights.set(index, id)
      }
    }
    for (const [index, id] of this.prefabLights ?? []) {
      const [x, y, z] = cellCoordinates(index)
      if (!this.changes.get(columnKey(chunkOf(x), chunkOf(z)))?.has(index)) {
        yield blockLight([x, y, z], id, blocks[id].rootsOnPlanter ? this.knownConstructionAt : undefined)
      }
    }
    if (this.dock.station) for (const [index, id] of this.dock.station.constructionBlocks()) {
      if (emitsLight(id)) yield blockLight(cellCoordinates(index), id)
    }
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
    if (this.authoritative) {
      this.water.wake(x, y, z)
      this.lava.wake(x, y, z)
      if (blocks[this.baseAt(x, y + 1, z)]?.floats || blocks[this.baseAt(x, y - 1, z)]?.floats) this.gravity.wake(x, y, z)
    }
    this.onFlow?.(x, y, z, level)
    return true
  }

  applyFlow(x: number, y: number, z: number, level: number) {
    if (!this.inBounds(x, y, z) || y === MIN_Y || this.dock.voxel(x, y, z) !== undefined || (level !== Block.Air && !isFlow(level))) return
    if (this.baseAt(x, y, z) === UNKNOWN) this.storeFlow(x, y, z, level)
    else this.writeFlow(x, y, z, level)
  }

  onBlockChange?: (change: BlockChange) => void
  onFlow?: (x: number, y: number, z: number, level: number) => void
  onMeshOpening?: (columns: readonly Column[]) => void

  set(x: number, y: number, z: number, block: number): boolean {
    const cell: Vec3 = [x, y, z]
    if (!this.editableCell(cell, block)) return false
    const old = this.baseAt(x, y, z)
    if (old === UNKNOWN || old === Block.Base || revealRiver(block, old) === RIVER_WATER) return false
    const voxel = this.voxelAt(x, y, z)
    if (this.authoritative) {
      if (block === Block.Water && isLava(voxel)) return this.solidifyLava(cell, cooledLava(voxel, WATER_STRENGTH))
      if (isLava(block) && isWater(voxel)) {
        const water = this.water.makeRoom(cell, mobileWaterStrength(voxel))
        return water !== null && this.commitBlockChanges([{ kind: 'lava', cell, block: cooledLava(block, waterStrength(voxel)) }], { water })
      }
    }
    const partner = bedPartner(cell, block)
    if (partner) {
      if (block >= Block.Bed + 4) return false
      return this.replaceBlockStates([{ cell, from: Block.Air, block }, { ...partner, from: Block.Air }])
    }
    if (bedPartner(cell, old) && block === Block.Air) return this.removeBed(cell, old, 'edit')
    if (old === block) return this.restoreLiquid(cell, block)
    const volume = mobileWaterStrength(voxel)
    const water = this.authoritative && volume && canFall(block) && !this.riverFeeds(x, y, z)
      ? this.water.makeRoom(cell, volume) : []
    return water !== null && this.commitBlockChanges([{ kind: 'edit', cell, block }], { water })
  }

  /** Validate all loaded, dry states first, then write only the transitions that change a voxel. */
  replaceBlockStates(transitions: readonly BlockTransition[]): boolean {
    const cells = new Set<number>()
    const changes: BlockChange[] = []
    for (const { cell, from, block } of transitions) {
      if (!this.editableCell(cell, block) || this.voxelAt(...cell) !== from ||
        isWater(from) || isWater(block) || isLava(from) || isLava(block)) return false
      const [x, y, z] = cell
      const index = cellIndex(x, y, z)
      const original = this.changes.get(columnKey(chunkOf(x), chunkOf(z)))?.get(index)?.original
      if (cells.has(index) || revealRiver(block, original) !== block) return false
      cells.add(index)
      if (block !== from) changes.push({ kind: 'edit', cell, block })
    }
    return this.commitBlockChanges(changes)
  }

  moveLava(from: Vec3, to: Vec3, remaining: number, received: number) {
    const target = this.voxelAt(...to)
    if (!this.authoritative || !isLava(this.voxelAt(...from)) || (target !== Block.Air && !isLava(target))) return false
    return this.commitBlockChanges([
      { kind: 'lava', cell: from, block: remaining },
      { kind: 'lava', cell: to, block: received },
    ])
  }

  solidifyLava(cell: Vec3, rock: number) {
    return this.authoritative && isLava(this.voxelAt(...cell)) && this.commitBlockChanges([{ kind: 'lava', cell, block: rock }])
  }

  growSapling(root: Vec3, sapling: number, writes: Iterable<BlockWrite>, occupied?: (cell: Vec3) => boolean): boolean {
    if (!saplings.has(sapling) || this.baseAt(...root) !== sapling) return false
    const changes: BlockChange[] = []
    for (const write of writes) {
      const { cell } = write
      if (this.voxelAt(...cell) !== (sameCell(root, cell) ? sapling : Block.Air) || occupied?.(cell)) return false
      changes.push({ ...write, kind: 'growth' })
    }
    return this.commitBlockChanges(changes)
  }

  collectLeafLitter(x: number, y: number, z: number): boolean {
    return isLeafLitter(this.baseAt(x, y, z)) &&
      this.commitBlockChanges([{ kind: 'pickup', cell: [x, y, z], block: Block.Air }])
  }

  /** Remove the block at `cell` in an explosion or as a charge is lit; the dock, bedrock and filled chests stay. */
  blast(cell: Vec3): boolean {
    const state = this.baseAt(...cell)
    if (bedPartner(cell, state)) return this.authoritative && this.removeBed(cell, state, 'blast')
    return this.authoritative && this.editableCell(cell, Block.Air) &&
      this.commitBlockChanges([{ kind: 'blast', cell, block: Block.Air }])
  }

  private removeBed(cell: Vec3, state: number, kind: 'edit' | 'blast') {
    const partner = bedPartner(cell, state)!
    const other = this.baseAt(...partner.cell)
    if (other === UNKNOWN) return false
    const changes: BlockChange[] = [{ cell, kind, block: Block.Air }]
    if (other === partner.block) changes.push({ cell: partner.cell, kind, block: Block.Air })
    return this.commitBlockChanges(changes)
  }

  detachWallTorch(cell: Vec3): boolean {
    const block = this.baseAt(...cell)
    return wallTorchDirection(block) !== undefined &&
      this.commitBlockChanges([{ kind: 'gravity', cell, block: blocks[block].drop }])
  }

  dropBlock(from: Vec3, to: Vec3, moved?: (from: Vec3, to: Vec3) => void) {
    if (to[1] !== from[1] - 1 || !this.inBounds(...to) || this.dock.voxel(...to) !== undefined) return false
    const block = this.baseAt(...from)
    const below = this.baseAt(...to)
    const debris = isLeafLitter(below)
    if (!canFall(block) || to[1] === MIN_Y || (below !== Block.Air && !isWater(below) && !debris)) return false
    const sideways = Math.abs(to[0] - from[0]) + Math.abs(to[2] - from[2])
    const intended = to
    if (sideways && (sideways !== 1 || !isTreeFoliage(block) || this.voxelAt(...to) !== Block.Air ||
      this.voxelAt(to[0], from[1], to[2]) !== Block.Air || this.dock.voxel(to[0], from[1], to[2]) !== undefined)) return false
    const liquid = this.voxelAt(...to)
    if (floatsOn(block, liquid)) return false
    const seed = seedForLeaves(block, this.terrain.biome)
    const result = seed ? seed.litter + Number(hashAt(...from, this.leafSeed) < .16) : block
    if (isLeafLitter(result)) {
      const stack: Vec3 = below === Block.Air ? [to[0], to[1] - 1, to[2]] : to
      const resting = this.baseAt(...stack)
      if (isLeafLitter(resting)) {
        const neighbor = leafLanding(this, stack)
        if (neighbor) to = neighbor
        else {
          const combined = combinedLeafLitter(result, resting)
          if (combined === undefined || !this.commitBlockChanges([
            { kind: 'gravity', cell: from, block: Block.Air },
            { kind: 'gravity', cell: stack, block: combined },
          ])) return false
          moved?.(from, stack)
          return true
        }
      }
    }
    const partner = bedPartner(from, block)
    if (partner) return this.dropBed(from, to, block, partner, moved)
    const displaced = mobileWaterStrength(this.voxelAt(...to))
    const door = doorStates[block]
    const above: Vec3 = [from[0], from[1] + 1, from[2]]
    const upper = door && !door.upper ? doorId(door.kind, door.facing, door.open, true) : undefined
    const paired = upper !== undefined && this.baseAt(...above) === upper
    const vacated = paired ? above : from
    const changes: BlockChange[] = [
      { kind: 'gravity', cell: vacated, block: debris && !isLeafLitter(result) ? below : Block.Air },
    ]
    if (paired) changes.push({ kind: 'gravity', cell: from, block: upper })
    changes.push({ kind: 'gravity', cell: to, block: result, driftFrom: sideways && to === intended ? from : undefined })
    if (!this.commitBlockChanges(changes, {
      chestMove: isChest(block) ? { from, to } : undefined,
      water: displaced ? [{ cell: vacated, level: flowingWater(displaced) }] : undefined,
    })) return false
    moved?.(from, to)
    if (paired) moved?.(above, from)
    return true
  }

  /** Move both halves together and displace the water below each into its vacated cell. */
  private dropBed(from: Vec3, to: Vec3, block: number, partner: NonNullable<ReturnType<typeof bedPartner>>,
    moved?: (from: Vec3, to: Vec3) => void) {
    if (this.baseAt(...partner.cell) !== partner.block) return false
    const landing: Vec3 = [partner.cell[0], to[1], partner.cell[2]]
    const changes: BlockChange[] = []
    const water: { cell: Vec3; level: number }[] = []
    for (const [source, target, state] of [[from, to, block], [partner.cell, landing, partner.block]] as const) {
      const ground = this.baseAt(...target)
      if (ground !== Block.Air && !isWater(ground) && !isLeafLitter(ground)) return false
      changes.push({ kind: 'gravity', cell: source, block: isLeafLitter(ground) ? ground : Block.Air },
        { kind: 'gravity', cell: target, block: state })
      const displaced = mobileWaterStrength(this.voxelAt(...target))
      if (displaced) water.push({ cell: source, level: flowingWater(displaced) })
    }
    if (!this.commitBlockChanges(changes, { water })) return false
    moved?.(from, to)
    moved?.(partner.cell, landing)
    return true
  }

  /** Rise through water by exchanging the block and the actual liquid volume above it. */
  raiseFloatingBlock(from: Vec3, to: Vec3, moved?: (from: Vec3, to: Vec3) => void) {
    const block = this.baseAt(...from)
    const liquid = this.voxelAt(...to)
    if (to[0] !== from[0] || to[1] !== from[1] + 1 || to[2] !== from[2] ||
      !this.inBounds(...to) || !floatsOn(block, liquid) || this.dock.voxel(...to) !== undefined) return false
    const displaced = mobileWaterStrength(liquid)
    if (!this.commitBlockChanges([
      { kind: 'gravity', cell: from, block: Block.Air },
      { kind: 'gravity', cell: to, block },
    ], { water: displaced ? [{ cell: from, level: flowingWater(displaced) }] : undefined })) return false
    moved?.(from, to)
    return true
  }

  private editableCell([x, y, z]: Vec3, block: number) {
    return this.inBounds(x, y, z) && y > MIN_Y && this.dock.voxel(x, y, z) === undefined &&
      Boolean(blocks[block]) && block !== Block.Base && !isDockBlock(block)
  }

  private restoreLiquid(cell: Vec3, block: number): boolean {
    if (block === Block.Air) return this.writeFlow(...cell, Block.Air)
    if (block === Block.Water && waterStrength(this.voxelAt(...cell)) < WATER_STRENGTH) {
      return this.writeFlow(...cell, flowingWater(WATER_STRENGTH))
    }
    return false
  }

  /** Validate the whole change before writing any cell and publish only the completed state. */
  private commitBlockChanges(changes: readonly BlockChange[], { chestMove, water = [] }: BlockConsequences = {}): boolean {
    const previous: number[] = []
    for (const { cell, block } of changes) {
      if (!this.editableCell(cell, block)) return false
      const old = this.baseAt(...cell)
      if (old === UNKNOWN || old === Block.Base || old === block) return false
      if (isChest(old) && this.chests.hasItems(cell) && !(chestMove && sameCell(cell, chestMove.from))) return false
      previous.push(old)
    }
    const deltas = changes.map(({ cell, block }, index) => this.writeBlock(cell, block, previous[index]))
    if (chestMove) this.chests.relocate(chestMove.from, chestMove.to)
    changes.forEach(({ cell, block }, index) => this.refreshBlock(cell, block, previous[index]))
    for (const { cell, level } of water) this.writeFlow(...cell, level)
    for (const delta of deltas) if (delta) this.onBlockDelta?.(delta.index, delta.block)
    for (const change of changes) this.onBlockChange?.(change)
    return changes.length > 0
  }

  private writeBlock([x, y, z]: Vec3, block: number, old: number) {
    const key = columnKey(chunkOf(x), chunkOf(z))
    const column = this.columns.get(key)
    const index = cellIndex(x, y, z)
    const original = this.changes.get(key)?.get(index)?.original ?? (old === UNKNOWN ? undefined : old)
    const id = revealRiver(block, original)
    if (column?.data) {
      const lx = localOf(x), lz = localOf(z)
      const address = columnIndex(lx, y, lz)
      writeColumnVoxel({ ...column, data: column.data }, lx, y, lz, id)
      if (emitsLight(id)) (column.lights ??= new Map()).set(address, id)
      else if (emitsLight(old)) column.lights?.delete(address)
    }
    this.storeFlow(x, y, z, undefined)
    if (this.record(x, y, z, { id, original }, false)) return { index, block: id === original ? undefined : id }
  }

  private refreshBlock([x, y, z]: Vec3, block: number, old: number) {
    if (old === UNKNOWN) return
    const previous = blocks[old === RIVER_WATER ? Block.Water : old]
    const opening = previous.solid && !blocks[block].occludes
    const relight = previous.occludes !== blocks[block].occludes || previous.skyTransmission !== blocks[block].skyTransmission
    this.invalidateAt(chunkOf(x), chunkOf(z), localOf(x), localOf(z), opening, relight)
    if (this.authoritative) {
      this.water.wake(x, y, z)
      this.water.wake(x, y + 1, z)
      this.lava.wake(x, y, z)
      this.gravity.wake(x, y, z)
      if (isLeafLitter(old)) this.gravity.wake(x, y + 1, z)
      this.growth.track(cellIndex(x, y, z), block)
    }
  }

  /** Record a confirmed server edit even when its column has not streamed in. */
  applyRemote(x: number, y: number, z: number, block: number) {
    const cell: Vec3 = [x, y, z]
    if (!this.editableCell(cell, block)) return
    const old = this.baseAt(x, y, z)
    if (old === Block.Base) return
    if (old === block) {
      this.restoreLiquid(cell, block)
      return
    }
    const delta = this.writeBlock(cell, block, old)
    this.refreshBlock(cell, block, old)
    if (delta) this.onBlockDelta?.(delta.index, delta.block)
  }

  /** Find a column record, reusing the previous hit because neighbouring voxel reads cluster in one column. */
  columnAt(cx: number, cz: number) {
    const last = this.lastColumn
    if (last?.x === cx && last.z === cz) return last
    const column = this.columns.get(columnKey(cx, cz))
    if (column) this.lastColumn = column
    return column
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

  acceptData(cx: number, cz: number, revision: number, data: Uint16Array<ArrayBuffer>,
    oceanFloor?: Int16Array<ArrayBuffer> | null, sections?: ColumnVoxels['sections']): boolean {
    const key = columnKey(cx, cz)
    const column = this.columns.get(key)
    if (!column || column.revision !== revision || column.data) return false
    column.oceanFloor = oceanFloor === undefined ? this.terrain.underwaterFloors(cx, cz, data) : oceanFloor ?? undefined
    column.sections = sections ?? this.terrain.generateSubsurface(cx, cz, data, column.oceanFloor)
    new PrefabColumn(data, cx, cz).place(this.dock)
    const used = usedSurfaceVoxels(data)
    const surface = column.data = used === data.length ? data : data.slice(0, used)
    this.applyColumnDeltas(key, column, surface)
    if (this.authoritative) {
      for (const [index, delta] of this.changes.get(key) ?? []) {
        const [x, y, z] = cellCoordinates(index)
        this.water.wake(x, y, z)
        this.water.wake(x, y + 1, z)
        this.lava.wake(x, y, z)
        this.gravity.wake(x, y, z)
        this.growth.track(index, delta.id)
      }
      this.wakeSeams(cx, cz)
      this.lava.columnLoaded(cx, cz, surface)
      for (const [cy, cells] of column.sections) this.lava.columnLoaded(cx, cz, cells, cy * SIZE)
      this.gravity.columnLoaded(cx, cz, surface)
    }
    this.revision++ // The first loaded column can have no neighbors to invalidate.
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
      const id = revealRiver(delta.id, delta.original)
      writeColumnVoxel(layer, lx, y, lz, id)
      if (id === delta.original) this.record(x, y, z, { id, original: delta.original })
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
        this.lava.wake(x, y, z)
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
    if (this.lastColumn?.x === cx && this.lastColumn.z === cz) this.lastColumn = undefined
    if (hadData) {
      this.revision++
      this.invalidateNeighbors(cx, cz)
    }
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
    if (before !== after && (this.prefabLights?.has(address) ||
        blocks[before ?? value.original ?? UNKNOWN]?.plantingSurface !== undefined ||
        blocks[after ?? value.original ?? UNKNOWN]?.plantingSurface !== undefined)) this.lightChanges++
    if (notify && before !== after) this.onBlockDelta?.(address, after)
    return before !== after
  }

  private invalidate(cx: number, cz: number) {
    const column = this.columns.get(columnKey(cx, cz))
    if (!column?.data) return
    column.revision = ++this.revision
    return column
  }

  private invalidateAt(cx: number, cz: number, lx: number, lz: number, opening = false, relight = false) {
    const column = this.invalidate(cx, cz)
    const dx = lx === 0 ? -1 : lx === SIZE - 1 ? 1 : 0
    const dz = lz === 0 ? -1 : lz === SIZE - 1 ? 1 : 0
    const eastWest = dx ? this.invalidate(cx + dx, cz) : undefined
    const northSouth = dz ? this.invalidate(cx, cz + dz) : undefined
    const diagonal = dx && dz ? this.invalidate(cx + dx, cz + dz) : undefined
    if (opening && (dx || dz)) {
      this.onMeshOpening?.([column, eastWest, northSouth, diagonal].filter(neighbor => neighbor !== undefined))
    }
    if (relight) {
      const reach = CAVE_LIGHT_REACH + 1
      const lightX = lx < reach ? -1 : lx >= SIZE - reach ? 1 : 0
      const lightZ = lz < reach ? -1 : lz >= SIZE - reach ? 1 : 0
      if (lightX && !dx) this.invalidate(cx + lightX, cz)
      if (lightZ && !dz) this.invalidate(cx, cz + lightZ)
      if (lightX && lightZ && !(dx && dz)) this.invalidate(cx + lightX, cz + lightZ)
    }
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
