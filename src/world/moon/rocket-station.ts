import type { VoxelBrush, VoxelPrefab } from 'slop3.js/voxel/brush'
import { Block } from '../block-ids'
import { cellIndex, HEIGHT, type Vec3 } from '../grid'
import { DOCK_DECK } from '../harbor'
import { LUNAR_GROUND } from './landscape'
import { lunarBase } from './lunar-base'
import { BOARDING_DISTANCE, gantry, launchPad, pierLink, type Place } from './launch-pad'

const CLEARANCE = 24

/** A protected launch deck, served by a side pier on an island or a central base on a moon. */
export class RocketStation implements VoxelPrefab {
  readonly deck: number
  readonly position: Vec3
  readonly rocket: Vec3
  private readonly cells = new Map<number, number>()
  private readonly footprint = new Set<number>()
  private minX: number
  private maxX: number
  private minZ: number
  private maxZ: number

  constructor(readonly x: number, readonly z: number, readonly lunar: boolean, readonly seed: number, side = 1) {
    this.deck = lunar ? LUNAR_GROUND : DOCK_DECK
    this.rocket = [x + .5, this.deck + 1, z + .5]
    this.position = [x + .5, this.deck + 1, z + BOARDING_DISTANCE + .5]
    this.minX = this.maxX = x
    this.minZ = this.maxZ = z
    const put: Place = (dx, dy, dz, block) => {
      this.cells.set(cellIndex(x + dx, this.deck + dy, z + dz), block)
      this.footprint.add(cellIndex(x + dx, 0, z + dz))
      this.minX = Math.min(this.minX, x + dx)
      this.maxX = Math.max(this.maxX, x + dx)
      this.minZ = Math.min(this.minZ, z + dz)
      this.maxZ = Math.max(this.maxZ, z + dz)
    }
    launchPad(put, lunar)
    gantry(put, seed % 2 ? 1 : -1, lunar ? 9 + seed % 5 : 10)
    if (lunar) lunarBase(put, seed)
    else pierLink(put, side)
  }

  /** Face the whole rocket from the striped approach, at foot level or at camera height. */
  arrival(eyeHeight = 0) {
    const [x, y, z] = this.position
    const position: Vec3 = [x, y + eyeHeight, z]
    return { position, yaw: 0, pitch: .36 }
  }

  atLanding([x, y, z]: Vec3) {
    const dx = Math.abs(x - this.rocket[0]), dz = Math.abs(z - this.rocket[2])
    if (y < this.deck + .9 || y > this.deck + 1.5) return false
    const apron = dx <= 3.3 && z >= this.rocket[2] && dz <= BOARDING_DISTANCE + 1.3
    return apron || dx <= 7.3 && dz <= 7.3 && dx + dz <= 11.6
  }

  reserves(minX: number, maxX: number, minZ: number, maxZ: number) {
    return minX <= this.maxX && maxX >= this.minX && minZ <= this.maxZ && maxZ >= this.minZ
  }

  *constructionBlocks(): IterableIterator<[number, number]> {
    for (const entry of this.cells) if (entry[1] !== Block.Rocket) yield entry
  }

  /** Keep the flight corridor clear to the sky and reserve headroom along the rest of the deck. */
  voxel(x: number, y: number, z: number) {
    if (!this.reserves(x, x, z, z) || !this.footprint.has(cellIndex(x, 0, z))) return
    const block = this.cells.get(cellIndex(x, y, z))
    if (block !== undefined) return block
    if (y >= this.deck && (y <= this.deck + CLEARANCE || Math.hypot(x - this.x, z - this.z) <= 3)) return Block.Air
  }

  stamp(column: VoxelBrush) {
    if (!this.reserves(column.minX, column.maxX, column.minZ, column.maxZ)) return
    for (let z = Math.max(this.minZ, column.minZ); z <= Math.min(this.maxZ, column.maxZ); z++) {
      for (let x = Math.max(this.minX, column.minX); x <= Math.min(this.maxX, column.maxX); x++) {
        if (!this.footprint.has(cellIndex(x, 0, z))) continue
        const top = this.deck + CLEARANCE
        if (Math.hypot(x - this.x, z - this.z) <= 3) column.fill([x, top + 1, z], [x, HEIGHT - 1, z], Block.Air)
        for (let y = this.deck - 6; y <= top; y++) {
          const block = this.voxel(x, y, z)
          if (block !== undefined) column.write(x, y, z, block)
        }
      }
    }
  }
}
