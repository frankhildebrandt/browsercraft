import { isDockBlock } from '../blocks/catalog'
import { Block } from './block-ids'
import { WIDTH, cellIndex, islandMin } from './grid'
import type { Vec3 } from './grid'
import { DOCK_DECK as DECK, HARBOR_CEILING, HarborLayout } from './harbor'
import { seedHash } from './noise'
import { splitExpeditionSeed } from './expedition-density'
import { OCEAN_FLOOR, OCEAN_SURFACE, WATERLINE } from './ocean'
import type { DockSite } from './dock-site'
import type { VoxelBrush, VoxelPrefab } from './prefabs/voxel-brush'

export const DOCK_POSITION: Vec3 = [.5, DECK + 1, 121.5]
const MOORED_BOAT_HEIGHT = OCEAN_SURFACE + .03
export const MOORED_BOAT: Vec3 = [.5, MOORED_BOAT_HEIGHT, 126.8]

export function atDock([x, y, z]: Vec3, edge = 3, landing = 118, end = 123) {
  return x >= -edge + .3 && x <= edge + .7 && z >= landing + .3 && z <= end + .7 &&
    y >= DECK + .8 && y <= DECK + 2
}

export class DockLayout implements VoxelPrefab {
  readonly position: Vec3
  readonly moored: Vec3
  readonly centerX: number
  private readonly harbor: HarborLayout

  constructor(seed: string, surface: (x: number, z: number) => number, depth: number = WIDTH, site?: DockSite, ramp = false) {
    const boundary = islandMin(depth) + depth - 1
    this.centerX = site?.x ?? 0
    const localSurface = (x: number, z: number) => surface(x + this.centerX, z)
    let shore = site?.shore ?? boundary
    if (!site) while (shore > 20 && Math.max(localSurface(-1, shore), localSurface(0, shore), localSurface(1, shore)) <= WATERLINE) shore--
    this.harbor = new HarborLayout(seedHash(splitExpeditionSeed(seed).base), shore, boundary, localSurface, ramp)
    const { end } = this.harbor
    this.position = [this.centerX + .5, DECK + 1, end - 1.5]
    this.moored = [this.centerX + .5, MOORED_BOAT_HEIGHT, end + 8.8]
  }

  get trailHead(): Vec3 { return [this.centerX, this.harbor.deck(this.harbor.start), this.harbor.start] }

  atLanding([x, y, z]: Vec3) {
    const { landing, end } = this.harbor
    return atDock([x - this.centerX, y, z], this.harbor.deckEdge(Math.floor(z)), landing, end)
  }

  reserves(minX: number, maxX: number, minZ: number, maxZ: number) {
    const { channelEdge, start, boundary } = this.harbor
    return minX <= this.centerX + channelEdge && maxX >= this.centerX - channelEdge && minZ <= boundary && maxZ >= start - 10
  }

  /** Enumerate built dock cells from the same layout as the detailed chunks. */
  *constructionBlocks(): IterableIterator<[index: number, block: number]> {
    const { start, end, channelEdge } = this.harbor
    for (let z = start; z <= end; z++) {
      for (let x = this.centerX - channelEdge; x <= this.centerX + channelEdge; x++) {
        for (let y = OCEAN_FLOOR; y <= HARBOR_CEILING; y++) {
          const block = this.voxel(x, y, z)
          if (block !== undefined && (isDockBlock(block) || block === Block.StoneStairs + 2)) yield [cellIndex(x, y, z), block]
        }
      }
    }
  }

  *torchCells(): IterableIterator<Vec3> {
    for (const [x, y, z] of this.harbor.torches) yield [x + this.centerX, y, z]
  }

  voxel(x: number, y: number, z: number): number | undefined { return this.harbor.voxel(x - this.centerX, y, z) }

  /** Stamp infrastructure after terrain generation and before applying editable cells. */
  stamp(column: VoxelBrush) {
    const { channelEdge, start, boundary } = this.harbor
    for (let z = Math.max(column.minZ, start); z <= Math.min(column.maxZ, boundary); z++) {
      for (let x = Math.max(column.minX, this.centerX - channelEdge); x <= Math.min(column.maxX, this.centerX + channelEdge); x++) {
        for (let y = OCEAN_FLOOR; y <= HARBOR_CEILING; y++) {
          const id = this.voxel(x, y, z)
          if (id !== undefined) column.write(x, y, z, id)
        }
      }
    }
  }
}
