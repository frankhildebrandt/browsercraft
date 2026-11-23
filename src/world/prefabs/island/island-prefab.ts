import type { Vec3 } from '../../grid'
import { hashAt, seedHash } from '../../noise'
import type { VoxelBrush, VoxelPrefab } from '../voxel-brush'
import type { PrefabDesign } from './prefab-design'
import { PrefabBuilder, type PrefabPalette, type TerrainHeight } from './prefab-builder'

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
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  topY: number

  constructor(readonly design: PrefabDesign, at: Vec3, seed: number, palette: PrefabPalette, surface: TerrainHeight,
    readonly fit?: PrefabFit) {
    const designSeed = seed ^ seedHash(design.id)
    const rotation = fit?.rotation ?? Math.floor(hashAt(at[0], at[1] + 1, at[2], designSeed) * 4)
    super(at, rotation, palette, surface, (from, to, block) => this.add(from, to, block))
    this.seed = designSeed
    this.x = at[0]
    this.y = at[1]
    this.z = at[2]
    this.minX = this.maxX = this.x
    this.minZ = this.maxZ = this.z
    this.topY = this.y
    const { width, length, height } = design.profile
    this.width = width + Number(this.roll(2) > .64)
    this.length = length + Number(this.roll(3) > .58)
    this.height = height + Number(this.roll(4) > .48)
    design.shape(this)
  }

  roll(tag: number, x = 0, z = 0) { return hashAt(this.x + x, this.y + tag, this.z + z, this.seed) }

  /** Choose a repeatable look for a named feature, independent of other choices. */
  appearance<const Style>(feature: string, options: readonly [Style, ...Style[]]): Style {
    const roll = hashAt(this.x, this.y, this.z, this.seed ^ seedHash(feature))
    return options[Math.floor(roll * options.length)]
  }

  private add(from: Vec3, to: Vec3, block: number) {
    this.minX = Math.min(this.minX, from[0], to[0])
    this.maxX = Math.max(this.maxX, from[0], to[0])
    this.minZ = Math.min(this.minZ, from[2], to[2])
    this.maxZ = Math.max(this.maxZ, from[2], to[2])
    this.topY = Math.max(this.topY, from[1], to[1])
    this.boxes.push([from, to, block])
  }

  foundation(w: number, h: number, block = this.palette.stone, y = 0) {
    for (let x = -w; x <= w; x++) for (let z = -h; z <= h; z++) this.post(x, y, z, block)
  }

  stamp(brush: VoxelBrush) {
    for (const [from, to, block] of this.boxes) brush.fill(from, to, block)
  }

  /** Resolve the final above-ground voxels represented by the distant construction mesh. */
  *overview(): IterableIterator<[Vec3, number]> {
    const layers = new Map<string, [Vec3, number]>()
    for (const [a, b, block] of this.boxes) {
      for (let z = Math.min(a[2], b[2]); z <= Math.max(a[2], b[2]); z++) {
        for (let x = Math.min(a[0], b[0]); x <= Math.max(a[0], b[0]); x++) {
          const bottom = Math.max(this.surface(x, z) + 1, Math.min(a[1], b[1]))
          for (let y = bottom; y <= Math.max(a[1], b[1]); y++) layers.set(`${x},${y},${z}`, [[x, y, z], block])
        }
      }
    }
    yield* layers.values()
  }
}
