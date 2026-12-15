import { blendGrid } from 'slop3.js/terrain/blend'
import { TerrainRing, type Neighbours } from 'slop3.js/terrain/ring'
import { stitchEdge } from 'slop3.js/terrain/skirts'
import { belowSurface, sampleSurface } from 'slop3.js/terrain/surface-map'
import { SIZE, islandMin } from './grid'
import { SUBMERGED_EDGE, overviewEdgeHeight } from './overview-edges'
import type { OverviewEdges } from './overview-edges'
import type { TerrainAppearance } from './terrain-appearance'
import { faceTile } from './tiles'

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

const mix = (from: number, to: number, t: number) => from + (to - from) * t

/** Insert one ring of terrain between published voxel columns and the island overview. */
export class TerrainTransition {
  private readonly samples = new Map<number, HeightSample>()
  private readonly ring: TerrainRing<TransitionPatch>
  private readonly minX: number
  private readonly minZ: number

  constructor(private readonly width: number, private readonly look: GroundLook,
    private readonly palette: Uint8Array, private readonly surface: (x: number, z: number) => readonly [number, number],
    private readonly voxelHeight?: (x: number, z: number, height: number, block: number) => number | undefined,
    private readonly depth = width) {
    this.minX = islandMin(width)
    this.minZ = islandMin(depth)
    const step = Math.min(2, look.edges.step)
    this.ring = new TerrainRing(width / SIZE, depth / SIZE, (x, z, neighbours) => {
      const patch = this.buildPatch(x, z, step, neighbours)
      return patch.indices.length ? patch : undefined
    })
  }

  invalidateVoxel(x: number, z: number) {
    this.ring.invalidate(x - this.minX / SIZE, z - this.minZ / SIZE)
  }

  build(covered: Uint8Array, active?: Iterable<number>): TransitionSurface {
    const mesh: TransitionSurface = { ...emptyTransitionPatch(), mask: new Uint8Array(covered.length) }
    this.ring.visit(covered, (i, patch) => {
      mesh.mask[i] = 255
      appendTransitionPatch(mesh, patch)
    }, active)
    return mesh
  }

  patchAt(covered: Uint8Array, x: number, z: number) {
    return this.ring.at(covered, x, z)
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

  private buildPatch(x: number, z: number, step: number, neighbours: Neighbours) {
    const patch = emptyTransitionPatch()
    if (belowSurface(this.look.appearance, x * SIZE, z * SIZE, SIZE, SUBMERGED_EDGE - 8)) return patch
    const gridSide = SIZE / step + 1
    const points = blendGrid(SIZE, step, neighbours, (u, v, blend, rim) => {
      const wx = x * SIZE + u, wz = z * SIZE + v
      const overview = sampleSurface(this.look.appearance, wx, wz)
      const height = rim ? overviewEdgeHeight(this.look.edges, wx, wz) :
        mix(Math.max(SUBMERGED_EDGE, this.getSurface(wx, wz).height + 1), Math.max(SUBMERGED_EDGE, overview[0]), blend)
      return { x: wx + this.minX, y: height, z: wz + this.minZ, overview, blend }
    })

    for (let v = 0; v < gridSide - 1; v++) {
      for (let u = 0; u < gridSide - 1; u++) {
        const j = u + v * gridSide
        const corners = [points[j], points[j + gridSide], points[j + gridSide + 1], points[j + 1]]
        if (corners.every(point => point.y <= SUBMERGED_EDGE)) continue
        const center = Math.floor(step / 2)
        const { block } = this.getSurface(x * SIZE + u * step + center, z * SIZE + v * step + center)
        this.append(patch, corners, faceTile(block, 1))
      }
    }
    if (patch.indices.length && this.voxelHeight) {
      const cellX = x * SIZE + this.minX, cellZ = z * SIZE + this.minZ
      const last = gridSide - 1
      if (neighbours(-1, 0) === 'near') this.stitch(patch, points, 0, gridSide, step, cellX - 1, cellZ, 0, 1)
      if (neighbours(1, 0) === 'near') this.stitch(patch, points, last, gridSide, step, cellX + SIZE, cellZ, 0, 1)
      if (neighbours(0, -1) === 'near') this.stitch(patch, points, 0, 1, step, cellX, cellZ - 1, 1, 0)
      if (neighbours(0, 1) === 'near') this.stitch(patch, points, last * gridSide, 1, step, cellX, cellZ + SIZE, 1, 0)
    }
    return patch
  }

  /** Close the join against the unmodified voxel surface one block at a time. */
  private stitch(mesh: TransitionPatch, edge: readonly GroundPoint[], start: number, stride: number, step: number,
    x: number, z: number, dx: number, dz: number) {
    stitchEdge(edge, { start, stride, span: SIZE, step }, t => {
      const vx = x + dx * t, vz = z + dz * t
      const sample = this.getSurface(vx - this.minX, vz - this.minZ)
      const height = this.voxelHeight?.(vx, vz, sample.height, sample.block)
      if (height !== undefined) return { height, block: sample.block }
    }, (quad, sample) => this.append(mesh, quad, faceTile(sample.block, 0)))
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
}
