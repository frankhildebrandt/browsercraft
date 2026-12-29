import type { Vec3 } from '../../grid'
import { Block } from '../../block-ids'
import { hashAt, seedHash } from '../../noise'
import type { VoxelBrush, VoxelPrefab } from 'slop3.js/voxel/brush'
import type { PrefabDesign } from './prefab-design'
import { prefabBearings, type LandmarkData } from './landmark-view'
import { PrefabBuilder, type PrefabAccess, type PrefabChest, type PrefabPalette, type PrefabPost, type TerrainHeight } from './prefab-builder'
import type { PrefabWorkspot } from '../../../game/npcs/npc-chores'
import { prefabChoice, prefabRoll } from './prefab-dice'

type Box = readonly [from: Vec3, to: Vec3, block: number]
export interface PrefabFit { rotation: 0 | 1; halfLength: number; halfWidth: number }

export class IslandPrefab extends PrefabBuilder implements VoxelPrefab {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly width: number
  readonly length: number
  readonly height: number
  readonly seed: number
  private readonly boxes: Box[] = []
  readonly accessPoints: PrefabAccess[] = []
  private readonly treasureChests: PrefabChest[] = []
  /** Where the residents of this prefab work, in world coordinates. */
  readonly workspots: PrefabWorkspot[] = []
  /** Residents with a fixed place in this prefab, in world coordinates. */
  readonly posts: PrefabPost[] = []
  private readonly settings = new Map<string, string | number>()
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  minY: number
  topY: number

  constructor(readonly design: PrefabDesign, at: Vec3, seed: number, palette: PrefabPalette, surface: TerrainHeight,
    readonly fit?: PrefabFit, facing?: number) {
    const designSeed = seed ^ seedHash(design.id)
    const rotation = fit?.rotation ?? facing ?? Math.floor(hashAt(at[0], at[1] + 1, at[2], designSeed) * 4)
    super(at, rotation, palette, surface, (from, to, block) => this.add(from, to, block),
      point => this.accessPoints.push(point), chest => this.treasureChests.push(chest), spot => this.workspots.push(spot),
      post => this.posts.push(post))
    this.seed = designSeed
    this.x = at[0]
    this.y = at[1]
    this.z = at[2]
    this.minX = this.maxX = this.x
    this.minZ = this.maxZ = this.z
    this.minY = this.topY = this.y
    const { width, length, height } = design.profile
    this.width = width + Number(this.roll(2) > .64)
    this.length = length + Number(this.roll(3) > .58)
    this.height = height + Number(this.roll(4) > .48)
    design.shape(this)
  }

  roll(tag: number, x = 0, z = 0) { return prefabRoll(this, tag, x, z) }

  /** Choose a repeatable look for a named feature, independent of other choices. */
  appearance<const Style>(feature: string, options: readonly [Style, ...Style[]]): Style {
    const value = prefabChoice(this, feature, options)
    if (typeof value === 'string' || typeof value === 'number') this.describe(feature, value)
    return value
  }

  describe(label: string, value: string | number) { this.settings.set(label, value) }
  get configuration(): ReadonlyMap<string, string | number> { return this.settings }
  get bearing() { return prefabBearings[this.rotation] }

  /** Keep all three local axes together for scene waypoints and interaction checks. */
  describePoint(label: string, x: number, y: number, z: number) {
    this.describe(label + 'X', x)
    this.describe(label + 'Y', y)
    this.describe(label + 'Z', z)
  }

  /** Record a visible patch for the scene at the same time as placing it. */
  glowMoss(x: number, y: number, z: number) {
    this.cell(x, y, z, Block.GlowMoss)
    this.describePoint('Moos', x, y, z)
  }

  /** Original draw commands, shared with the chunk index without expanding or copying geometry. */
  get volumes(): readonly Box[] { return this.boxes }

  landmarkData(): LandmarkData {
    const { design: { id, name, lore, landmark, underground }, palette: { stone }, x, y, z, seed, minX, maxX, minY, topY, minZ, maxZ, bearing, configuration } = this
    const volumes = new Int32Array(this.boxes.length * 7)
    for (const [i, [a, b, block]] of this.boxes.entries()) {
      volumes.set([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]),
        Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2]), block], i * 7)
    }
    return { design: { id, name, lore, landmark, underground }, palette: { stone }, x, y, z, seed, minX, maxX, minY, topY, minZ, maxZ, bearing, configuration, volumes }
  }

  get chests(): readonly PrefabChest[] {
    return this.treasureChests.filter(({ at }) => this.writtenBlock(at) === Block.Chest)
  }

  contains([x, y, z]: Vec3) {
    return x >= this.minX && x < this.maxX + 1 && z >= this.minZ && z < this.maxZ + 1 &&
      y >= this.minY && y <= this.topY + 1 &&
      (!this.design.underground || this.writtenBlock([Math.floor(x), Math.floor(y), Math.floor(z)]) !== undefined)
  }

  /** Find the final material written by this prefab at a specific voxel. */
  writtenBlock([x, y, z]: Vec3) {
    for (let i = this.boxes.length - 1; i >= 0; i--) {
      const [a, b, block] = this.boxes[i]
      if (between(x, a[0], b[0]) && between(y, a[1], b[1]) && between(z, a[2], b[2])) return block
    }
  }

  private add(from: Vec3, to: Vec3, block: number) {
    this.minX = Math.min(this.minX, from[0], to[0])
    this.maxX = Math.max(this.maxX, from[0], to[0])
    this.minZ = Math.min(this.minZ, from[2], to[2])
    this.maxZ = Math.max(this.maxZ, from[2], to[2])
    this.minY = Math.min(this.minY, from[1], to[1])
    this.topY = Math.max(this.topY, from[1], to[1])
    this.boxes.push([from, to, block])
  }

  foundation(w: number, h: number, block = this.palette.stone, y = 0) {
    for (let x = -w; x <= w; x++) for (let z = -h; z <= h; z++) this.post(x, y, z, block)
  }

  columnTop(_cx: number, _cz: number) { return this.topY }

  stamp(brush: VoxelBrush) {
    for (const [from, to, block] of this.boxes) brush.fill(from, to, block)
  }

  /** Resolve the final above-ground voxels represented by the distant construction mesh. */
  *overview(): IterableIterator<[Vec3, number]> {
    const layers = new Map<number, [Vec3, number]>()
    const width = this.maxX - this.minX + 1, depth = this.maxZ - this.minZ + 1
    const floors = new Int16Array(width * depth).fill(-32768)
    for (const [a, b, block] of this.boxes) {
      if (this.design.underground && Math.max(a[1], b[1]) < 0) continue
      for (let z = Math.min(a[2], b[2]); z <= Math.max(a[2], b[2]); z++) {
        for (let x = Math.min(a[0], b[0]); x <= Math.max(a[0], b[0]); x++) {
          const address = (x - this.minX) + (z - this.minZ) * width
          if (floors[address] === -32768) floors[address] = this.surface(x, z)
          const bottom = Math.max(floors[address] + 1, Math.min(a[1], b[1]))
          for (let y = bottom; y <= Math.max(a[1], b[1]); y++) {
            const address3d = address + (y - this.minY) * width * depth
            if (block === Block.Air) layers.delete(address3d)
            else layers.set(address3d, [[x, y, z], block])
          }
        }
      }
    }
    yield* layers.values()
  }
}

const between = (value: number, a: number, b: number) => value >= Math.min(a, b) && value <= Math.max(a, b)
