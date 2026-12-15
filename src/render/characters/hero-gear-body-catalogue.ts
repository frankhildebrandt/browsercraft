import { subdivideTriangle } from 'slop3.js/geometry/subdivide'
import { reshapeGeometry } from 'slop3.js/three/reshape'
import { Vector3 } from 'three'
import { bodyGearVariant } from '../../characters/body-gear-catalog'
import type { Gear } from '../../characters/wardrobe'
import type { Vec3 } from '../../world/grid'
import type { HeroGearRig } from './hero-gear-rig'
import { gearPart } from './gear-mesh'
import type { BodySlot, Section } from './hero-gear-body-fit'
import { neckline } from './hero-gear-body-neckline'
import { PixelMesh, type Finish, type PixelColor } from './pixel-mesh'
import { isTailoredChest } from './tailored-chest'

/** The measured lining replaces the catalogue's rectangular backing; retain its buckles and raised plates. */
class FittedCatalogueMesh extends PixelMesh {
  constructor(private readonly width: number, private readonly height: number, private readonly depth: number) {
    super()
  }

  override box(x: number, y: number, z: number, w: number, h: number, d: number, color: PixelColor, material: Finish = 'matte') {
    if (Math.abs(x) < .001 && Math.abs(z) < .001 && w > .8 * this.width && h > .60 * this.height && d > .7 * this.depth) return
    super.box(x, y, z, w, h, d, color, material)
  }
}

/** Adapt each baked catalogue cut to the garment's measured waist, shoulder, shin or instep. */
export function catalogue(rig: HeroGearRig, slot: BodySlot, gear: Gear, rows: Section[], scale: Vec3 = [1, 1, 1]) {
  const first = rows[0], last = rows.at(-1)!
  const width = Math.max(...rows.map(row => row.width)), depth = Math.max(...rows.map(row => row.depth))
  const height = last.y - first.y
  const mesh = new FittedCatalogueMesh(width, height, depth)
  gearPart(mesh, slot, gear, [0, (first.y + last.y) / 2, 0], [width * scale[0], height * scale[1], depth * scale[2]], rig.anatomy)
  const part = mesh.mesh()
  const curve = slot === 'chest' || slot === 'waist'
  if (curve) {
    const authored = slot === 'chest' && isTailoredChest(bodyGearVariant('chest', gear.piece)?.id)
    const span = authored ? .30 : slot === 'chest' && gear.piece === 3 ? .185 : .145
    const source = part.geometry
    part.geometry = reshapeGeometry(source, face => subdivideTriangle(face, width * span, { axes: 'xy' }))
    source.dispose()
  }
  const attr = part.geometry.attributes.position, normals = part.geometry.attributes.normal
  const normal = new Vector3()
  for (let i = 0; i < attr.count; i++) {
    const y = attr.getY(i)
    const upper = rows.findIndex(row => row.y >= y)
    const a = upper < 0 ? last : rows[Math.max(0, upper - 1)]
    const b = upper < 0 ? last : rows[upper]
    const t = b === a ? 0 : (y - a.y) / (b.y - a.y)
    const value = (key: keyof Section) => a[key] + (b[key] - a[key]) * t
    const x = attr.getX(i) / width, rawZ = attr.getZ(i) / depth
    const z = Math.abs(rawZ) <= .51 ? rawZ : Math.sign(rawZ) * (.51 + (Math.abs(rawZ) - .51) * .37)
    const arc = Math.max(-1.48, Math.min(1.48, 2.45 * x))
    const across = curve ? .5 * Math.sin(arc) : x
    const surface = Math.min(.5, Math.abs(rawZ)) * Math.cos(arc) + Math.max(0, Math.abs(rawZ) - .5) * .43
    const front = curve ? Math.sign(z) * surface : z
    if (curve) {
      normal.fromBufferAttribute(normals, i)
      const yaw = arc * Math.sign(z)
      const nx = normal.x * Math.cos(yaw) + normal.z * Math.sin(yaw)
      const nz = normal.z * Math.cos(yaw) - normal.x * Math.sin(yaw)
      normal.set(nx, normal.y, nz).normalize()
      normals.setXYZ(i, normal.x, normal.y, normal.z)
    }
    const px = value('x') + across * value('width'), pz = value('z') + front * value('depth')
    attr.setXYZ(i, px, slot === 'chest' ? neckline(px, y, pz, width) : y, pz)
  }
  part.geometry.computeBoundingSphere()
  return part
}
