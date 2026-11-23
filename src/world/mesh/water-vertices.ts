import type { BlockReader, Vec3 } from '../grid'
import { SIZE } from '../grid'
import { floodedReefOrnament } from '../reef-water'
import { FALLING_WATER, isWater, waterHeight } from '../water-level'
import { waterCorner } from '../water-surface'

interface WaterVertex { height: number; depth: number; flow: Vec3 }

const CORNER_SIDE = SIZE + 1
const CELL_SIDE = SIZE + 2
const OPTICAL_DEPTH = 36

function slope(first: number, second: number) {
  return first && second ? first - second : 0
}

/** Share height, optical depth and current between all faces meeting at a lattice corner. */
export class WaterVertices {
  private readonly corners = new Map<number, WaterVertex>()
  private readonly depths = new Map<number, number>()

  constructor(private readonly read: BlockReader) {}

  at(x: number, y: number, z: number): WaterVertex {
    const key = x + z * CORNER_SIDE + y * CORNER_SIDE ** 2
    let corner = this.corners.get(key)
    if (corner) return corner

    const nw = this.read(x - 1, y, z - 1)
    const ne = this.read(x, y, z - 1)
    const sw = this.read(x - 1, y, z)
    const se = this.read(x, y, z)
    const a = waterHeight(nw), b = waterHeight(ne), c = waterHeight(sw), d = waterHeight(se)
    const wet = Number(a > 0) + Number(b > 0) + Number(c > 0) + Number(d > 0)
    const height = waterCorner(this.read, x, y, z)
    if (wet && height === 0) {
      const lower = this.at(x, y - 1, z)
      corner = { ...lower, height }
      this.corners.set(key, corner)
      return corner
    }
    const depth = (this.depth(x - 1, y, z - 1, a) + this.depth(x, y, z - 1, b) +
      this.depth(x - 1, y, z, c) + this.depth(x, y, z, d)) / (wet || 1)
    const vx = slope(a, b) + slope(c, d)
    const vz = slope(a, c) + slope(b, d)
    const speed = Math.max(1, Math.hypot(vx, vz))
    const falling = Number(nw === FALLING_WATER) + Number(ne === FALLING_WATER) +
      Number(sw === FALLING_WATER) + Number(se === FALLING_WATER)
    corner = { height, depth, flow: [vx / speed, vz / speed, falling / (wet || 1)] }
    this.corners.set(key, corner)
    return corner
  }

  private depth(x: number, y: number, z: number, height: number) {
    if (!height) return 0
    const key = x + 1 + (z + 1) * CELL_SIDE + y * CELL_SIDE ** 2
    let depth = this.depths.get(key)
    if (depth !== undefined) return depth
    depth = height
    for (let below = y - 1; depth < OPTICAL_DEPTH; below--) {
      const block = this.read(x, below, z)
      if (!isWater(block) && !floodedReefOrnament(block, this.read, x, below, z)) break
      depth++
    }
    this.depths.set(key, depth)
    return depth
  }
}
