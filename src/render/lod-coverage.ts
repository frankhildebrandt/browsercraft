import { DataTexture, LinearFilter, RedFormat, Vector2 } from 'three'
import { SIZE, islandMin } from '../world/grid'

const BAND = 3

/** Build a signed distance in chunk units, centered between detailed and distant columns. */
export function lodBoundary(mask: Uint8Array, edge: Uint8Array, side: number, rows = side) {
  for (let z = 0; z < rows; z++) {
    for (let x = 0; x < side; x++) {
      const i = z * side + x
      const covered = mask[i]
      edge[i] = mask[i - (x > 0 ? 1 : 0)] !== covered || mask[i + (x + 1 < side ? 1 : 0)] !== covered ||
        mask[i - (z > 0 ? side : 0)] !== covered || mask[i + (z + 1 < rows ? side : 0)] !== covered ? 1 : BAND + 1
    }
  }
  // The two passes spread the signal across the edge strip in linear time.
  for (let i = 0; i < edge.length; i++) {
    const left = i % side ? edge[i - 1] : BAND + 1
    const above = i >= side ? edge[i - side] : BAND + 1
    edge[i] = Math.min(edge[i], left + 1, above + 1)
  }
  for (let i = edge.length - 1; i >= 0; i--) {
    const right = (i + 1) % side ? edge[i + 1] : BAND + 1
    const below = i + side < edge.length ? edge[i + side] : BAND + 1
    edge[i] = Math.min(edge[i], right + 1, below + 1)
  }
  for (let i = 0; i < edge.length; i++) {
    const distance = Math.min(1, (edge[i] - .5) / BAND)
    edge[i] = Math.round((.5 + (mask[i] ? .5 : -.5) * distance) * 255)
  }
}

/** Keep exact coverage for geometry and water, and a filtered field for appearance. */
export class LodCoverage {
  readonly mask = { value: null as DataTexture | null }
  readonly water = { value: null as DataTexture | null }
  readonly edge = { value: null as DataTexture | null }
  readonly projection = { islandSize: { value: new Vector2(1, 1) }, islandOrigin: { value: new Vector2() } }
  readonly active = new Set<number>()
  private rows = 0
  private minX = 0
  private minZ = 0
  private edgeRegion?: { left: number; top: number; right: number; bottom: number }
  private side = 0
  private covered = new Uint8Array(0)
  private distances = new Uint8Array(0)
  private voxelWater = new Uint8Array(0)
  private waterDirty = false
  private dirty = false

  get columns() { return this.covered }

  covers(x: number, z: number, span: number, depth = span) {
    const col = x - this.minX, row = z - this.minZ
    if (col < 0 || col + span > this.side || row < 0 || row + depth > this.rows) return false
    for (let dz = 0; dz < depth; dz++) {
      for (let dx = 0; dx < span; dx++) if (!this.covered[(row + dz) * this.side + col + dx]) return false
    }
    return true
  }

  isBorder(x: number, z: number) {
    const col = x - this.minX, row = z - this.minZ
    if (col < 0 || col >= this.side || row < 0 || row >= this.rows) return false
    const index = row * this.side + col
    return Boolean(this.covered[index]) && (col > 0 && !this.covered[index - 1] || col + 1 < this.side && !this.covered[index + 1] ||
      row > 0 && !this.covered[index - this.side] || row + 1 < this.rows && !this.covered[index + this.side])
  }

  reset(width = 0, depth = width) {
    this.mask.value?.dispose()
    this.edge.value?.dispose()
    this.water.value?.dispose()
    this.side = width / SIZE
    this.rows = depth / SIZE
    this.minX = islandMin(width) / SIZE
    this.minZ = islandMin(depth) / SIZE
    this.projection.islandSize.value.set(width || 1, depth || 1)
    this.projection.islandOrigin.value.set(this.minX * SIZE, this.minZ * SIZE)
    this.active.clear()
    this.edgeRegion = undefined
    this.covered = new Uint8Array(this.side * this.rows)
    this.distances = new Uint8Array(this.covered.length)
    this.voxelWater = new Uint8Array(this.covered.length)
    this.mask.value = width ? new DataTexture(this.covered, this.side, this.rows, RedFormat) : null
    this.edge.value = width ? new DataTexture(this.distances, this.side, this.rows, RedFormat) : null
    this.water.value = width ? new DataTexture(this.voxelWater, this.side, this.rows, RedFormat) : null
    if (this.edge.value) this.edge.value.minFilter = this.edge.value.magFilter = LinearFilter
    this.dirty = Boolean(width)
    this.waterDirty = this.dirty
  }

  setColumn(x: number, z: number, drawn: boolean, openSea = false) {
    const col = x - this.minX, row = z - this.minZ
    if (col < 0 || col >= this.side || row < 0 || row >= this.rows) return false
    const index = row * this.side + col
    const value = drawn ? 255 : 0
    const water = openSea ? 0 : value
    if (water !== this.voxelWater[index]) {
      this.voxelWater[index] = water
      this.waterDirty = true
    }
    if (this.covered[index] === value) return false
    this.covered[index] = value
    if (drawn) this.active.add(index)
    else this.active.delete(index)
    this.dirty = true
    return true
  }

  update(): boolean {
    if (this.waterDirty && this.water.value) {
      this.water.value.needsUpdate = true
      this.waterDirty = false
    }
    if (!this.dirty || !this.mask.value || !this.edge.value) return false
    this.updateEdge()
    this.mask.value.needsUpdate = this.edge.value.needsUpdate = true
    this.dirty = false
    return true
  }

  /** The signed edge only changes near resident chunks, even on a regional map. */
  private updateEdge() {
    const previous = this.edgeRegion
    if (previous) {
      for (let row = previous.top; row <= previous.bottom; row++) {
        const offset = row * this.side
        this.distances.fill(0, offset + previous.left, offset + previous.right + 1)
      }
    }
    this.edgeRegion = undefined
    if (!this.active.size) return
    let left = this.side, top = this.rows, right = 0, bottom = 0
    for (const index of this.active) {
      const x = index % this.side, z = Math.floor(index / this.side)
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, z)
      bottom = Math.max(bottom, z)
    }
    const pad = BAND + 1
    left = Math.max(0, left - pad)
    top = Math.max(0, top - pad)
    right = Math.min(this.side - 1, right + pad)
    bottom = Math.min(this.rows - 1, bottom + pad)
    this.edgeRegion = { left, top, right, bottom }
    const width = right - left + 1, rows = bottom - top + 1
    const covered = new Uint8Array(width * rows)
    for (let row = 0; row < rows; row++) {
      const offset = (top + row) * this.side + left
      covered.set(this.covered.subarray(offset, offset + width), row * width)
    }
    const edge = new Uint8Array(covered.length)
    lodBoundary(covered, edge, width, rows)
    for (let row = 0; row < rows; row++) {
      this.distances.set(edge.subarray(row * width, (row + 1) * width), (top + row) * this.side + left)
    }
  }

}
