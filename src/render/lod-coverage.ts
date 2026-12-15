import { CoverageMask } from 'slop3.js/voxel/coverage'
import { CoverageTextures } from 'slop3.js/three/coverage'
import { Vector2 } from 'three'
import { SIZE, islandMin } from '../world/grid'

export { coverageBand as lodBoundary } from 'slop3.js/voxel/coverage'

/** Keep exact coverage for geometry and water, and a filtered field for appearance. */
export class LodCoverage {
  private readonly textures = new CoverageTextures()
  readonly mask = this.textures.mask
  readonly water = this.textures.subset
  readonly edge = this.textures.edge
  readonly projection = { islandSize: { value: new Vector2(1, 1) }, islandOrigin: { value: new Vector2() } }
  private grid = new CoverageMask(0)
  private minX = 0
  private minZ = 0

  get columns() { return this.grid.mask }
  get active() { return this.grid.active }

  covers(x: number, z: number, span: number, depth = span) {
    return this.grid.covers(x - this.minX, z - this.minZ, span, depth)
  }

  isBorder(x: number, z: number) {
    return this.grid.isBorder(x - this.minX, z - this.minZ)
  }

  reset(width = 0, depth = width) {
    const side = width / SIZE, rows = depth / SIZE
    this.grid = new CoverageMask(side, rows)
    this.minX = islandMin(width) / SIZE
    this.minZ = islandMin(depth) / SIZE
    this.projection.islandSize.value.set(width || 1, depth || 1)
    this.projection.islandOrigin.value.set(this.minX * SIZE, this.minZ * SIZE)
    this.textures.bind(this.grid, true)
  }

  setColumn(x: number, z: number, drawn: boolean, openSea = false) {
    return this.textures.set(x - this.minX, z - this.minZ, drawn, !openSea)
  }

  update() { return this.textures.update() }
}
