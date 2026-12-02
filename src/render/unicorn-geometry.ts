import { BufferGeometry, Color, Float32BufferAttribute, Uint16BufferAttribute, Vector3 } from 'three'
import type { Vec3 } from '../world/grid'
import type { CoatTile } from './unicorn-coat'
import { coatUv } from './unicorn-coat'

export type Ring = [x: number, y: number, z: number, halfWidth: number, halfDepth: number, color?: number, joint?: number, jointWeight?: number]
export interface Joint { name: string; center: Vec3; parent: number }

export class UnicornGeometry {
  readonly joints: Joint[] = []
  private positions: number[] = []
  private colors: number[] = []
  private uvs: number[] = []
  private bones: number[] = []
  private weights: number[] = []
  private faces: number[] = []
  private seams: number[] = []

  joint(name: string, center: Vec3, parent = 0) {
    return this.joints.push({ name, center, parent }) - 1
  }

  /** Elliptical sections perpendicular to the centerline, with a continuous UV around each section. */
  tube(tile: CoatTile, tint: number, bone: number, sides: number, rings: Ring[]) {
    const start = this.positions.length / 3, stride = sides + 1
    const direction = new Vector3(), width = new Vector3(), depth = new Vector3(), rgb = new Color()
    let length = 0
    const distances = rings.map(([x, y, z], i) => {
      if (i) length += Math.hypot(x - rings[i - 1][0], y - rings[i - 1][1], z - rings[i - 1][2])
      return length
    })
    for (const [row, [x, y, z, rx, ry, dye, joint, weight]] of rings.entries()) {
      const prev = rings[Math.max(0, row - 1)], next = rings[Math.min(row + 1, rings.length - 1)]
      direction.set(next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]).normalize()
      width.set(1, 0, 0)
      if (Math.abs(direction.x) > .95) width.set(0, 0, 1)
      depth.crossVectors(width, direction).normalize()
      width.crossVectors(direction, depth).normalize()
      rgb.setHex(dye ?? tint)
      const first = start + stride * row
      this.seams.push(first, first + sides)
      for (let side = 0; side <= sides; side++) {
        const u = side / sides, angle = (u - .25) * Math.PI * 2
        const a = rx * Math.cos(angle), b = ry * Math.sin(angle)
        this.positions.push(x + width.x * a + depth.x * b, y + width.y * a + depth.y * b, z + width.z * a + depth.z * b)
        this.colors.push(rgb.r, rgb.g, rgb.b)
        this.uvs.push(...coatUv(tile, u, distances[row] / length))
        this.bones.push(bone, joint ?? bone, 0, 0)
        this.weights.push(1 - (weight ?? 0), weight ?? 0, 0, 0)
        if (row && side < sides) {
          const i = first + side
          this.faces.push(i - stride, i, i + 1, i - stride, i + 1, i - stride + 1)
        }
      }
    }
    const last = start + (rings.length - 1) * stride
    for (let i = 1; i < sides - 1; i++) this.faces.push(start, start + i, start + i + 1, last, last + i + 1, last + i)
  }

  bead(color: number, bone: number, x: number, y: number, z: number, rx: number, ry: number, rz: number, sides = 8) {
    this.tube('plain', color, bone, sides, [
      [x, y - ry, z, rx * .25, rz * .25], [x, y - .52 * ry, z, rx * .85, rz * .85],
      [x, y, z, rx, rz], [x, y + .56 * ry, z, rx * .82, rz * .82], [x, y + ry, z, .18 * rx, .18 * rz],
    ])
  }

  finish() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('uv', new Float32BufferAttribute(this.uvs, 2))
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    geometry.setAttribute('skinIndex', new Uint16BufferAttribute(this.bones, 4))
    geometry.setAttribute('skinWeight', new Float32BufferAttribute(this.weights, 4))
    geometry.setIndex(this.faces)
    geometry.computeVertexNormals()
    const normal = geometry.getAttribute('normal'), a = new Vector3(), b = new Vector3()
    for (let i = 0; i < this.seams.length; i += 2) {
      const first = this.seams[i], last = this.seams[i + 1]
      a.fromBufferAttribute(normal, first).add(b.fromBufferAttribute(normal, last)).normalize()
      normal.setXYZ(first, a.x, a.y, a.z)
      normal.setXYZ(last, a.x, a.y, a.z)
    }
    return geometry
  }
}
