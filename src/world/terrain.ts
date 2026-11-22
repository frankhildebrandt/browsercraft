import { Block } from './blocks'
import { AREA, COAST_GENERATOR_VERSION, GENERATOR_VERSION, HEIGHT, MAX, MIN, SIZE, columnIndex } from './grid'
import { hashAt, noise, seedHash } from './noise'
import { CROWN_RADIUS, stampTree, treeKind } from './tree-crowns'
import type { TreeKind } from './tree-crowns'

import { WATERLINE, coastHeight, isCoastalSand } from './ocean'

export { WATERLINE } from './ocean'
const TREES = [[1, 7, 'oak'], [7, 1, 'poplar'], [-7, 3, 'willow'], [9, -5, 'spruce']] as const
const TREE_GRID = 5
const RIDGE_X = -44
const RIDGE_Z = -42

export class Terrain {
  private readonly seed: number

  constructor(seed: string, readonly version = GENERATOR_VERSION) {
    this.seed = seedHash(seed)
  }

  surface(x: number, z: number): number {
    const broad = noise(x / 64, z / 64, this.seed)
    const hills = noise(x / 25, z / 25, this.seed + 2)
    const detail = noise(x / 9, z / 9, this.seed + 3)
    const lake = Math.max(0, 1 - Math.hypot((x - 17) / 48, (z + 36) / 41))
    const ridge = Math.max(0, 1 - Math.hypot((x - RIDGE_X) / 65, (z - RIDGE_Z) / 61))
    const natural = 25 + broad * 15 + hills * 12 + detail * 4 - lake * 31 + ridge * (19 + hills * 14)
    const clearing = Math.max(0, 1 - Math.hypot(x, z) / 20)
    const shoulder = 37 + x * .08 + z * .13
    const inland = Math.max(12, natural * (1 - clearing) + shoulder * clearing)
    return Math.floor(coastHeight(x, z, inland, this.seed))
  }

  private biome(x: number, z: number, height: number) {
    if (height <= WATERLINE + 1 || isCoastalSand(x, z, height, this.seed)) return Block.Sand
    if (Math.hypot((x - RIDGE_X) / 19, (z - RIDGE_Z) / 15) < .72) return Block.Stone
    if (height >= 49 + noise(x / 24, z / 24, this.seed + 5) * 10) return Block.Stone
    return Block.Meadow
  }

  generate(cx: number, cz: number): Uint16Array<ArrayBuffer> {
    const cells = new Uint16Array(AREA * HEIGHT)
    const startX = cx * SIZE
    const startZ = cz * SIZE
    for (let lz = 0; lz < SIZE; lz++) {
      for (let lx = 0; lx < SIZE; lx++) {
        const x = startX + lx
        const z = startZ + lz
        const surface = this.surface(x, z)
        const top = this.biome(x, z, surface)
        const dirt = 2 + Math.floor(hashAt(x, 0, z, this.seed) * 3)
        const index = columnIndex(lx, 0, lz)
        cells[index] = Block.Base
        for (let y = 1; y <= Math.max(surface, WATERLINE); y++) {
          let block: number = Block.Stone
          if (y > surface) block = Block.Water
          else if (y === surface) block = top
          else if (top !== Block.Stone && y >= surface - dirt) block = top === Block.Sand ? Block.Sand : Block.Earth
          else if ((y < surface - 5 && hashAt(x, y, z, this.seed + 18) < .012)
            || (x >= 3 && x <= 4 && z >= 2 && z <= 3 && y === surface - 5)) block = Block.Ore
          cells[index + y * AREA] = block
        }
      }
    }
    this.growTrees(cells, startX, startZ)
    return cells
  }

  /** A tree belongs to its world-space trunk anchor. Each column stamps the overlapping parts. */
  private growTrees(cells: Uint16Array, startX: number, startZ: number) {
    const minX = startX - CROWN_RADIUS
    const minZ = startZ - CROWN_RADIUS
    const maxX = startX + SIZE - 1 + CROWN_RADIUS
    const maxZ = startZ + SIZE - 1 + CROWN_RADIUS
    const stamp = (x: number, z: number, height: number, style: number, starter?: TreeKind) => {
      if (x < Math.max(MIN, minX) || x > Math.min(MAX, maxX) ||
          z < Math.max(MIN, minZ) || z > Math.min(MAX, maxZ)) return
      const y = this.surface(x, z)
      if (this.biome(x, z, y) !== Block.Meadow) return
      const set = (wx: number, wy: number, wz: number, material: number) => {
        const lx = wx - startX
        const lz = wz - startZ
        if (lx < 0 || lx >= SIZE || lz < 0 || lz >= SIZE || wy >= HEIGHT) return
        const index = columnIndex(lx, wy, lz)
        if (cells[index] === Block.Air || (material === Block.Log && cells[index] === Block.Leaves)) cells[index] = material
      }
      const kind = this.version <= COAST_GENERATOR_VERSION ? 'oak' : starter ?? treeKind(y, hashAt(x, 73, z, this.seed))
      stampTree(set, kind, x, y, z, height, style, this.seed)
    }
    for (const [x, z, kind] of TREES) stamp(x, z, 5, .3, kind)
    for (let gz = Math.floor(minZ / TREE_GRID); gz <= Math.floor(maxZ / TREE_GRID); gz++) {
      for (let gx = Math.floor(minX / TREE_GRID); gx <= Math.floor(maxX / TREE_GRID); gx++) {
        const x = gx * TREE_GRID + Math.floor(hashAt(gx, 12, gz, this.seed) * TREE_GRID)
        const z = gz * TREE_GRID + Math.floor(hashAt(gx, 15, gz, this.seed) * TREE_GRID)
        const forest = noise(x / 29, z / 29, this.seed + 8)
        const chance = forest > .52 ? .72 : .08
        if (Math.hypot(x, z) < 12 || hashAt(gx, 0, gz, this.seed) > chance) continue
        const style = hashAt(gx, 3, gz, this.seed)
        stamp(x, z, 4 + Math.floor(style * 4), style)
      }
    }
  }
}
