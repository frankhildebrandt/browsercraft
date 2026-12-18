import { isDockBlock } from '../blocks/catalog'
import { Block } from './block-ids'
import { WIDTH, cellIndex, islandMin } from './grid'
import type { Vec3 } from './grid'
import { DOCK_DECK as DECK, HARBOR_CEILING, HarborLayout } from './harbor'
import { BOARDING_DISTANCE } from './moon/launch-pad'
import { RocketStation } from './moon/rocket-station'
import { seedHash } from './noise'
import { splitExpeditionSeed } from './expedition-density'
import { OCEAN_FLOOR, OCEAN_SURFACE, WATERLINE } from './ocean'
import type { DockSite } from './dock-site'
import type { VoxelBrush, VoxelPrefab } from 'slop3.js/voxel/brush'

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
  readonly station?: RocketStation
  private readonly harbor?: HarborLayout

  constructor(seed: string, surface: (x: number, z: number) => number, depth: number = WIDTH, site?: DockSite, ramp = false, port?: 'island' | 'moon') {
    const hash = seedHash(splitExpeditionSeed(seed).base)
    if (port === 'moon') {
      this.station = new RocketStation(0, 0, true, hash)
      this.centerX = 0
      this.position = this.moored = this.station.position
      return
    }
    const boundary = islandMin(depth) + depth - 1
    this.centerX = site?.x ?? 0
    const localSurface = (x: number, z: number) => surface(x + this.centerX, z)
    let shore = site?.shore ?? boundary
    if (!site) while (shore > 20 && Math.max(localSurface(-1, shore), localSurface(0, shore), localSurface(1, shore)) <= WATERLINE) shore--
    this.harbor = new HarborLayout(hash, shore, boundary, localSurface, ramp)
    const { end } = this.harbor
    if (port) {
      const pad = end - 2 - BOARDING_DISTANCE
      const obstruction = (side: number) => Math.max(...[12, 19, 26].flatMap(x => [-7, 0, 7].map(z => localSurface(side * x, pad + z))))
      const side = obstruction(1) <= obstruction(-1) ? 1 : -1
      this.station = new RocketStation(this.centerX + side * 19, pad, false, hash, side)
    }
    this.position = [this.centerX + .5, DECK + 1, end - 1.5]
    this.moored = [this.centerX + .5, MOORED_BOAT_HEIGHT, end + 8.8]
  }

  get trailHead(): Vec3 { return this.harbor ? [this.centerX, this.harbor.deck(this.harbor.start), this.harbor.start] : this.position }

  atLanding([x, y, z]: Vec3) {
    if (!this.harbor) return false
    const { landing, end } = this.harbor
    return atDock([x - this.centerX, y, z], this.harbor.deckEdge(Math.floor(z)), landing, end)
  }

  reserves(minX: number, maxX: number, minZ: number, maxZ: number) {
    if (this.station?.reserves(minX, maxX, minZ, maxZ)) return true
    if (!this.harbor) return false
    const { channelEdge, start, boundary } = this.harbor
    return minX <= this.centerX + channelEdge && maxX >= this.centerX - channelEdge && minZ <= boundary && maxZ >= start - 10
  }

  /** Enumerate built dock cells from the same layout as the detailed chunks. */
  *constructionBlocks(): IterableIterator<[index: number, block: number]> {
    if (this.station) yield* this.station.constructionBlocks()
    if (!this.harbor) return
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
    if (!this.harbor) return
    for (const [x, y, z] of this.harbor.torches) yield [x + this.centerX, y, z]
  }

  voxel(x: number, y: number, z: number): number | undefined {
    return this.station?.voxel(x, y, z) ?? this.harbor?.voxel(x - this.centerX, y, z)
  }

  /** Stamp infrastructure after terrain generation and before applying editable cells. */
  stamp(column: VoxelBrush) {
    this.station?.stamp(column)
    if (!this.harbor) return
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
