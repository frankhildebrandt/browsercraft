import { CaveVolume, type CaveRoof } from 'slop3.js/voxel/caves'
import { blocks } from '../../../blocks/catalog'
import { Block } from '../../block-ids'
import { isMineral } from '../../geology'
import type { Vec3 } from '../../grid'
import { hashAt, noise } from '../../noise'
import type { CaveBrush } from '../cave-brush'
import type { CaveBounds } from '../cave-carver'
import type { ZoneRock } from './cave-zone'

/** How far the faces of a zone reach into the rock around a cavity. */
const THICKNESS = 1.5
const PATCH = 5

const paintable = (block: number) => block !== Block.Base && blocks[block]?.occludes === true && !isMineral(block)

/** Repaint the finished walls of a zone. Only rock changes, so cavities and liquids keep their shape. */
export class ZoneSkin {
  readonly minX: number
  readonly maxX: number
  readonly minZ: number
  readonly maxZ: number

  constructor(private readonly brush: CaveBrush, private readonly rock: ZoneRock, private readonly bounds: CaveBounds, private readonly seed: number) {
    this.minX = Math.max(brush.minX, bounds.minX)
    this.maxX = Math.min(brush.maxX, bounds.maxX)
    this.minZ = Math.max(brush.minZ, bounds.minZ)
    this.maxZ = Math.min(brush.maxZ, bounds.maxZ)
  }

  around({ center, radii: [rx, ry, rz], floor }: CaveVolume, roof: CaveRoof) {
    new CaveVolume(center, [rx + THICKNESS, ry + THICKNESS, rz + THICKNESS], this.seed, floor - 1).stamp(this, roof)
  }

  fill([x, y0, z]: Vec3, [, y1]: Vec3) {
    const { brush, rock, seed, bounds } = this
    const top = Math.min(y1, bounds.maxY)
    for (let y = Math.max(y0, bounds.minY); y <= top; y++) {
      if (!paintable(brush.read(x, y, z)) || !this.covered(x, y, z)) continue
      const accent = hashAt(x, y, z, seed + 8811) < rock.accents
      brush.write(x, y, z, accent ? rock.accent : this.underfoot(x, y, z) ? rock.floor : rock.wall)
    }
  }

  /** The sections below zero are also rebuilt on their own, so the topmost cell there never looks across zero. */
  private underfoot(x: number, y: number, z: number) {
    return y !== -1 && this.brush.read(x, y + 1, z) === Block.Air
  }

  private covered(x: number, y: number, z: number) {
    return noise((x + y * .6) / PATCH, (z - y * .8) / PATCH, this.seed + 8810) < this.rock.cover
  }
}
