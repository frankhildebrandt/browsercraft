import { Vector3 } from 'three'
import type { Box3 } from 'three'
import type { Gear, GearSlot } from '../../characters/wardrobe'
import { dyes } from '../../characters/catalog'
import type { HeroGearRig } from './hero-gear-rig'
import { neckline } from './hero-gear-body-neckline'
import { pixelPattern } from './gear-pattern'
import { loft } from './loft'
import type { Ring } from './loft'
import { PixelMesh, shade, type Finish } from './pixel-mesh'
import { gearMaterial } from '../../characters/wardrobe'

export type BodySlot = Extract<GearSlot, 'chest' | 'waist' | 'leftLeg' | 'rightLeg' | 'leftFoot' | 'rightFoot'>
export type Accepts = (x: number, y: number, z: number) => boolean

export interface Section {
  y: number
  x: number
  z: number
  width: number
  depth: number
}

/** Read the silhouette at several heights; wider samples bridge sparse, long low-poly faces. */
export function sections(rig: HeroGearRig, bones: string[], heights: readonly number[], clearance: number,
  accepts?: Accepts): Section[] {
  return heights.flatMap(y => {
    const broad = rig.bounds(bones, y - .075, y + .075, accepts)
    if (!broad) return []
    const band = rig.bounds(bones, y - .026, y + .026, accepts)
    const extent = (axis: 'x' | 'z', b: Box3) => b.max[axis] - b.min[axis]
    const axis = (key: 'x' | 'z') => {
      const b = band && extent(key, band) >= extent(key, broad) * .78 ? band : broad
      return [(b.min[key] + b.max[key]) / 2, extent(key, b) + 2 * clearance]
    }
    const [x, width] = axis('x'), [z, depth] = axis('z')
    return [{ y, x, z, width, depth }]
  })
}

export function finish(slot: BodySlot, gear: Gear): Finish {
  const name = gearMaterial(slot, gear.piece)
  if (name === 'Platte' || name === 'Lamellen') return 'metal'
  if (name === 'Leder') return 'leather'
  return name === 'Fell' ? 'hair' : 'cloth'
}

/** A continuous fitted lining and bound edges keep the patterned catalogue pieces over the base garment. */
export function lining(mesh: PixelMesh, rows: Section[], gear: Gear, material: Finish, pattern = false, collar = false) {
  const rings: Ring[] = rows.map(({ x, y, z, width, depth }, i) => ({
    y, radius: [width / 2, depth / 2], center: [x, z],
    swatch: i === 0 || i === rows.length - 2 ? 2 : 0,
  }))
  const primary = dyes[gear.primary][1], trim = dyes[gear.trim][1]
  const tube = loft(rings, 20, 1, true)
  const width = Math.max(...rows.map(row => row.width))
  const points = collar ? tube.points.map((value, i, p) =>
    i % 3 === 1 ? neckline(p[i - 1], value, p[i + 1], width) : value) : tube.points
  mesh.sculpt({ ...tube, points }, [0, 0, 0], [1, 1, 1], [primary, shade(primary, .65), trim], material, true)
  if (pattern) {
    const mid = rows[Math.floor(rows.length / 2)]
    const height = rows.at(-1)!.y - rows[0].y
    pixelPattern(mesh, gear, [mid.x, mid.y, mid.z + mid.depth / 2 + .003],
      mid.width * .42, height * .38, 1, material, false)
  }
}

/** Catalogue and fitted meshes are built in rest-model metres; the rig owns their eventual joint. */
export function mount(rig: HeroGearRig, slot: BodySlot, bone: string, part: ReturnType<PixelMesh['mesh']>) {
  const joint = rig.joints.getObjectByName(bone)!
  part.position.copy(rig.joints.worldToLocal(joint.getWorldPosition(new Vector3()))).multiplyScalar(-1)
  rig.mount(slot, bone, part)
}
