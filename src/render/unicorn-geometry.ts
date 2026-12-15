import { tube, type TubeMesh } from 'slop3.js/geometry/tube'
import { skinGeometry } from 'slop3.js/three/skin-geometry'
import type { Joint } from 'slop3.js/three/skeleton'
import { Color } from 'three'
import type { Vec3 } from '../world/grid'
import type { CoatTile } from './unicorn-coat'
import { coatUv } from './unicorn-coat'

export type Ring = [x: number, y: number, z: number, halfWidth: number, halfDepth: number, color?: number, joint?: number, jointWeight?: number]

export class UnicornGeometry {
  readonly joints: Joint[] = []
  private readonly surface: TubeMesh = { positions: [], uvs: [], indices: [], seams: [] }
  private readonly colors: number[] = []
  private readonly skinIndices: number[] = []
  private readonly skinWeights: number[] = []

  joint(name: string, center: Vec3, parent = 0) {
    return this.joints.push(this.joints.length ? { name, center, parent } : { name, center }) - 1
  }

  /** Paint the new rows in coat-atlas space and attach their two-joint blends. */
  tube(tile: CoatTile, tint: number, bone: number, sides: number, rings: Ring[]) {
    let offset = this.surface.uvs.length
    const { uvs } = tube(rings, sides, this.surface)
    const rgb = new Color()
    for (const [, , , , , dye, joint, weight = 0] of rings) {
      rgb.setHex(dye ?? tint)
      for (let side = 0; side <= sides; side++) {
        const [u, v] = coatUv(tile, uvs[offset], uvs[offset + 1])
        uvs[offset++] = u
        uvs[offset++] = v
        this.colors.push(rgb.r, rgb.g, rgb.b)
        this.skinIndices.push(bone, joint ?? bone, 0, 0)
        this.skinWeights.push(1 - weight, weight, 0, 0)
      }
    }
  }

  bead(color: number, bone: number, x: number, y: number, z: number, rx: number, ry: number, rz: number, sides = 8) {
    this.tube('plain', color, bone, sides, [
      [x, y - ry, z, rx * .25, rz * .25], [x, y - .52 * ry, z, rx * .85, rz * .85],
      [x, y, z, rx, rz], [x, y + .56 * ry, z, rx * .82, rz * .82], [x, y + ry, z, .18 * rx, .18 * rz],
    ])
  }

  finish() {
    const { surface, colors, skinIndices, skinWeights } = this
    return skinGeometry({ ...surface, colors, skinIndices, skinWeights })
  }
}
