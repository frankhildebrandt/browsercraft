import { CoverageMask } from 'slop3.js/voxel/coverage'
import { DataTexture, LinearFilter, RedFormat, Vector2 } from 'three'
import { SIZE, islandMin } from '../world/grid'

export { coverageBand as lodBoundary } from 'slop3.js/voxel/coverage'

/** Keep exact coverage for geometry and water, and a filtered field for appearance. */
export class LodCoverage {
  readonly mask = { value: null as DataTexture | null }
  readonly water = { value: null as DataTexture | null }
  readonly edge = { value: null as DataTexture | null }
  readonly projection = { islandSize: { value: new Vector2(1, 1) }, islandOrigin: { value: new Vector2() } }
  private grid = new CoverageMask(0)
  private minX = 0
  private minZ = 0
  private voxelWater = new Uint8Array(0)
  private waterDirty = false

  get columns() { return this.grid.mask }
  get active() { return this.grid.active }

  covers(x: number, z: number, span: number, depth = span) {
    return this.grid.covers(x - this.minX, z - this.minZ, span, depth)
  }

  isBorder(x: number, z: number) {
    return this.grid.isBorder(x - this.minX, z - this.minZ)
  }

  reset(width = 0, depth = width) {
    this.mask.value?.dispose()
    this.edge.value?.dispose()
    this.water.value?.dispose()
    const side = width / SIZE, rows = depth / SIZE
    this.grid = new CoverageMask(side, rows)
    this.minX = islandMin(width) / SIZE
    this.minZ = islandMin(depth) / SIZE
    this.projection.islandSize.value.set(width || 1, depth || 1)
    this.projection.islandOrigin.value.set(this.minX * SIZE, this.minZ * SIZE)
    this.voxelWater = new Uint8Array(this.grid.mask.length)
    this.mask.value = width ? new DataTexture(this.grid.mask, side, rows, RedFormat) : null
    this.edge.value = width ? new DataTexture(this.grid.edge, side, rows, RedFormat) : null
    this.water.value = width ? new DataTexture(this.voxelWater, side, rows, RedFormat) : null
    if (this.edge.value) this.edge.value.minFilter = this.edge.value.magFilter = LinearFilter
    this.waterDirty = Boolean(width)
  }

  setColumn(x: number, z: number, drawn: boolean, openSea = false) {
    const col = x - this.minX, row = z - this.minZ
    if (col < 0 || col >= this.grid.width || row < 0 || row >= this.grid.rows) return false
    const index = row * this.grid.width + col
    const value = drawn ? 255 : 0
    const water = openSea ? 0 : value
    if (water !== this.voxelWater[index]) {
      this.voxelWater[index] = water
      this.waterDirty = true
    }
    return this.grid.set(col, row, drawn)
  }

  update(): boolean {
    if (this.waterDirty && this.water.value) {
      this.water.value.needsUpdate = true
      this.waterDirty = false
    }
    if (!this.mask.value || !this.edge.value || !this.grid.update()) return false
    this.mask.value.needsUpdate = this.edge.value.needsUpdate = true
    return true
  }
}
