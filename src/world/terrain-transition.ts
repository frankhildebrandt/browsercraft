import { MIN_Y, SIZE, islandMin } from './grid'
import { SUBMERGED_EDGE, overviewEdgeHeight } from './overview-edges'
import type { OverviewEdges } from './overview-edges'
import type { TerrainAppearance } from './terrain-appearance'
import { faceTile } from './tiles'

const FAR = 0, VOXEL = 1, TRANSITION = 2
const SHADE = .86
const SAMPLE_LIMIT = 24_000

interface GroundLook {
  edges: OverviewEdges
  appearance: TerrainAppearance
}

interface HeightSample {
  height: number
  block: number
}

interface GroundPoint {
  x: number
  y: number
  z: number
  overview: number[]
  blend: number
}

export interface TransitionPatch {
  positions: number[]
  colors: number[]
  indices: number[]
  tiles: number[]
  textureWeights: number[]
}

export interface TransitionSurface extends TransitionPatch { mask: Uint8Array<ArrayBuffer> }
type ReadMode = (x: number, z: number) => number

export const emptyTransitionPatch = (): TransitionPatch => ({ positions: [], colors: [], indices: [], tiles: [], textureWeights: [] })

export function appendTransitionPatch(target: TransitionPatch, patch: TransitionPatch) {
  const { positions, colors, tiles, indices, textureWeights } = patch
  const base = target.positions.length / 3
  for (const index of indices) target.indices.push(base + index)
  target.positions.push(...positions)
  target.colors.push(...colors)
  target.tiles.push(...tiles)
  target.textureWeights.push(...textureWeights)
}

const smooth = (t: number) => t * t * (3 - 2 * t)
const mix = (from: number, to: number, t: number) => from + (to - from) * t

/** Insert one ring of terrain between published voxel columns and the island overview. */
export class TerrainTransition {
  private readonly samples = new Map<number, HeightSample>()
  private readonly patches = new Map<number, { signature: number; mesh: TransitionPatch }>()
  private readonly minX: number
  private readonly minZ: number
  private readonly side: number
  private readonly rows: number

  constructor(private readonly width: number, private readonly look: GroundLook,
    private readonly palette: Uint8Array, private readonly surface: (x: number, z: number) => readonly [number, number],
    private readonly voxelHeight?: (x: number, z: number, height: number, block: number) => number | undefined,
    private readonly depth = width) {
    this.minX = islandMin(width)
    this.minZ = islandMin(depth)
    this.side = width / SIZE
    this.rows = depth / SIZE
  }

  invalidateVoxel(x: number, z: number) {
    const col = x - this.minX / SIZE, row = z - this.minZ / SIZE
    for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      this.patches.delete(this.columnIndex(col + dx, row + dz))
    }
  }

  build(covered: Uint8Array, active: Iterable<number> = covered.keys()): TransitionSurface {
    const { side, rows } = this
    const candidates = new Set<number>()
    for (const index of active) {
      if (!covered[index]) continue
      const x = index % side, z = Math.floor(index / side)
      for (let dz = Math.max(0, z - 1); dz <= Math.min(rows - 1, z + 1); dz++) {
        for (let dx = Math.max(0, x - 1); dx <= Math.min(side - 1, x + 1); dx++) {
          const cell = dx + dz * side
          if (!covered[cell]) candidates.add(cell)
        }
      }
    }

    const mesh: TransitionSurface = { ...emptyTransitionPatch(), mask: new Uint8Array(covered.length) }
    for (const i of this.patches.keys()) if (!candidates.has(i)) this.patches.delete(i)
    for (const i of candidates) {
      const patch = this.patchAt(covered, i % side, Math.floor(i / side))
      if (!patch) continue
      mesh.mask[i] = 255
      appendTransitionPatch(mesh, patch)
    }
    return mesh
  }

  /** Rebuild a single column when its local coverage or adjoining voxel surfaces change. */
  patchAt(covered: Uint8Array, x: number, z: number): TransitionPatch | undefined {
    const index = this.columnIndex(x, z)
    if (index < 0) return
    if (this.mode(covered, x, z) !== TRANSITION) {
      this.patches.delete(index)
      return
    }
    const modes = new Uint8Array(9)
    let signature = 0
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const mode = this.mode(covered, x + dx, z + dz)
        modes[dx + 1 + (dz + 1) * 3] = mode
        signature = signature * 3 + mode
      }
    }
    let patch = this.patches.get(index)
    if (patch?.signature !== signature) {
      const modeAt = (cx: number, cz: number) => modes[cx - x + 1 + (cz - z + 1) * 3]
      patch = { signature, mesh: this.buildPatch(x, z, Math.min(2, this.look.edges.step), modeAt, this.getSurface) }
      this.patches.set(index, patch)
    }
    return patch.mesh.indices.length ? patch.mesh : undefined
  }

  private columnIndex(x: number, z: number) {
    return x < 0 || x >= this.side || z < 0 || z >= this.rows ? -1 : x + z * this.side
  }

  private mode(covered: Uint8Array, x: number, z: number) {
    const index = this.columnIndex(x, z)
    if (index < 0) return FAR
    if (covered[index]) return VOXEL
    for (let dz = Math.max(0, z - 1); dz <= Math.min(this.rows - 1, z + 1); dz++) {
      for (let dx = Math.max(0, x - 1); dx <= Math.min(this.side - 1, x + 1); dx++) {
        if (covered[dx + dz * this.side]) return TRANSITION
      }
    }
    return FAR
  }

  private readonly getSurface = (x: number, z: number): HeightSample => {
    const key = x + z * (this.width + 1)
    const existing = this.samples.get(key)
    if (existing) return existing
    const [height, block] = this.surface(Math.min(this.width - 1, x) + this.minX,
      Math.min(this.depth - 1, z) + this.minZ)
    const sample = { height, block }
    this.samples.set(key, sample)
    if (this.samples.size > SAMPLE_LIMIT) this.samples.delete(this.samples.keys().next().value!)
    return sample
  }

  private buildPatch(x: number, z: number, step: number, modeAt: ReadMode, surface: (x: number, z: number) => HeightSample) {
    const patch = emptyTransitionPatch()
    if (this.isSubmerged(x, z)) return patch
    const adjacent = []
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) if (modeAt(x + dx, z + dz) === VOXEL) adjacent.push([dx * SIZE, dz * SIZE])
    }
    const gridSide = SIZE / step + 1
    const points: GroundPoint[] = []
    for (let v = 0; v <= SIZE; v += step) {
      for (let u = 0; u <= SIZE; u += step) {
        const wx = x * SIZE + u, wz = z * SIZE + v
        const minX = u === 0 ? -1 : 0, maxX = u === SIZE ? 1 : 0
        const minZ = v === 0 ? -1 : 0, maxZ = v === SIZE ? 1 : 0
        let outer = false
        for (let dz = minZ; dz <= maxZ; dz++) {
          for (let dx = minX; dx <= maxX; dx++) outer ||= modeAt(x + dx, z + dz) === FAR
        }
        let distance = SIZE
        for (const [a, b] of adjacent) {
          distance = Math.min(distance, Math.max(0, a - u, u - (a + SIZE), b - v, v - (b + SIZE)))
        }
        const blend = outer ? 1 : smooth(distance / SIZE)
        const overview = this.overview(wx, wz)
        const height = outer ? overviewEdgeHeight(this.look.edges, wx, wz) :
          mix(Math.max(SUBMERGED_EDGE, surface(wx, wz).height + 1), Math.max(SUBMERGED_EDGE, overview[0]), blend)
        points.push({ x: wx + this.minX, y: height, z: wz + this.minZ, overview, blend })
      }
    }

    for (let v = 0; v < gridSide - 1; v++) {
      for (let u = 0; u < gridSide - 1; u++) {
        const j = u + v * gridSide
        const corners = [points[j], points[j + gridSide], points[j + gridSide + 1], points[j + 1]]
        if (corners.every(point => point.y <= SUBMERGED_EDGE)) continue
        const center = Math.floor(step / 2)
        const { block } = surface(x * SIZE + u * step + center, z * SIZE + v * step + center)
        this.append(patch, corners, faceTile(block, 1))
      }
    }
    if (patch.indices.length && this.voxelHeight) {
      const cellX = x * SIZE + this.minX, cellZ = z * SIZE + this.minZ
      const last = gridSide - 1
      if (modeAt(x - 1, z) === VOXEL) this.stitch(patch, points, 0, gridSide, step, cellX - 1, cellZ, 0, 1)
      if (modeAt(x + 1, z) === VOXEL) this.stitch(patch, points, last, gridSide, step, cellX + SIZE, cellZ, 0, 1)
      if (modeAt(x, z - 1) === VOXEL) this.stitch(patch, points, 0, 1, step, cellX, cellZ - 1, 1, 0)
      if (modeAt(x, z + 1) === VOXEL) this.stitch(patch, points, last * gridSide, 1, step, cellX, cellZ + SIZE, 1, 0)
    }
    return patch
  }

  private isSubmerged(x: number, z: number) {
    const { side, elevation, spacing } = this.look.appearance
    const samplesPerChunk = SIZE / spacing
    const fromX = x * samplesPerChunk, fromZ = z * samplesPerChunk
    for (let v = 0; v <= samplesPerChunk; v++) {
      for (let u = 0; u <= samplesPerChunk; u++) {
        const sample = (fromX + u + (fromZ + v) * side) * 2
        if (MIN_Y + elevation[sample] + elevation[sample + 1] * 256 > SUBMERGED_EDGE - 8) return false
      }
    }
    return true
  }

  /** Close the join against the unmodified voxel surface one block at a time. */
  private stitch(mesh: TransitionPatch, edge: readonly GroundPoint[], start: number, stride: number, step: number,
    x: number, z: number, dx: number, dz: number) {
    for (let t = 0; t < SIZE; t++) {
      const vx = x + dx * t, vz = z + dz * t
      const sample = this.getSurface(vx - this.minX, vz - this.minZ)
      const height = this.voxelHeight?.(vx, vz, sample.height, sample.block)
      if (height === undefined) continue
      const a = edge[start + Math.floor(t / step) * stride]
      const b = edge[start + (Math.floor(t / step) + 1) * stride]
      const point = (u: number): GroundPoint => ({ ...a, x: mix(a.x, b.x, u),
        z: mix(a.z, b.z, u), y: mix(a.y, b.y, u) })
      const left = point(t % step / step), right = point((t % step + 1) / step)
      if (Math.abs(left.y - height) < .001 && Math.abs(right.y - height) < .001) continue
      const tile = faceTile(sample.block, 0)
      this.append(mesh, [{ ...left, y: Math.min(left.y, height) }, { ...right, y: Math.min(right.y, height) },
        { ...right, y: Math.max(right.y, height) }, { ...left, y: Math.max(left.y, height) }], tile)
    }
  }

  private append(mesh: TransitionPatch, corners: readonly GroundPoint[], tile: number) {
    const base = mesh.positions.length / 3
    for (const { x, y, z, overview, blend } of corners) {
      mesh.positions.push(x, y, z)
      for (let color = 0; color < 3; color++) mesh.colors.push(Math.round(mix(this.palette[tile * 3 + color] * SHADE, overview[color + 1], blend)))
      mesh.tiles.push(tile)
      mesh.textureWeights.push((1 - blend) * 255)
    }
    if (Math.abs(corners[0].y - corners[2].y) < Math.abs(corners[1].y - corners[3].y)) {
      mesh.indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
    } else mesh.indices.push(base, base + 1, base + 3, base + 1, base + 2, base + 3)
  }

  private overview(x: number, z: number) {
    const { side, albedo, elevation, spacing } = this.look.appearance
    const px = x / spacing, pz = z / spacing
    const fx = px % 1, fz = pz % 1
    const a = Math.floor(pz) * side + Math.floor(px), b = Math.floor(pz) * side + Math.ceil(px)
    const c = Math.ceil(pz) * side + Math.floor(px), d = Math.ceil(pz) * side + Math.ceil(px)
    const sample = (read: (i: number) => number) => mix(mix(read(a), read(b), fx), mix(read(c), read(d), fx), fz)
    return [sample(i => MIN_Y + elevation[i * 2] + elevation[i * 2 + 1] * 256),
      sample(i => albedo[i * 4]), sample(i => albedo[i * 4 + 1]), sample(i => albedo[i * 4 + 2])]
  }
}
