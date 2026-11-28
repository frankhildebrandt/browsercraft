import { Float32BufferAttribute, MathUtils, Skeleton, SkinnedMesh, Sphere, Uint16BufferAttribute, Vector3 } from 'three'
import type { Bone } from 'three'
import { bodyGearVariant } from '../../characters/body-gear-catalog'
import { dyes } from '../../characters/catalog'
import type { Gear } from '../../characters/wardrobe'
import { ArmorFit } from './armor-fit'
import { PixelMesh, shade } from './pixel-mesh'
import type { MeshTemplate } from './pixel-mesh'
import { sleeveMeshes } from './sleeve-mesh-data'
import { armElbowY } from './rig-dimensions'

export const wearsLongSleeves = (chest: Gear) => !chest.piece || bodyGearVariant('chest', chest.piece)?.id === 'wrapCoat'

function clothColors(primary: number, seam: number, trim: number) {
  return [shade(primary, .58), primary, shade(primary, 1.20), seam, trim]
}

function underCuff(template: MeshTemplate, amountAt: (y: number) => number): MeshTemplate {
  const points = template.points.map((value, i) => {
    if (i % 3 === 1) return value
    const y = template.points[i - i % 3 + 1]
    return value * (1 - .19 * amountAt(y))
  })
  return { ...template, points }
}

/** Bind the continuous cloth to the existing upper arm and forearm. */
export function attachLongSleeve(arm: Bone, forearm: Bone, chest: Gear, wrist: Gear, shirt: number, size: number, side: number, label: string) {
  const mesh = new PixelMesh()
  const primary = chest.piece ? dyes[chest.primary][1] : shirt
  const seam = chest.piece ? dyes[chest.secondary][1] : shade(shirt, .78).getHex()
  const trim = chest.piece ? dyes[chest.trim][1] : shade(shirt, 1.29).getHex()
  const colors = clothColors(primary, seam, trim)
  const template = wrist.piece ? underCuff(sleeveMeshes.sleeve, y => MathUtils.smoothstep(-y, .251, .289)) : sleeveMeshes.sleeve
  mesh.sculpt(template, [0, 0, 0], [size * side, 1, size], colors, 'cloth', true)
  if (chest.piece) {
    const fit = new ArmorFit(mesh, chest, [0, 0, 0], [size, 1, size], { mirror: side, finish: 'matte' })
    fit.sculpt(sleeveMeshes.sleeveTab, colors, true)
    fit.inlay([0, -.106, .036, .044], .113)
  }
  const { geometry, material } = mesh.mesh()
  const position = geometry.attributes.position
  const weights = new Float32Array(position.count * 4), indices = new Uint16Array(position.count * 4)
  for (let i = 0; i < position.count; i++) {
    const lower = MathUtils.smoothstep(armElbowY - position.getY(i), -.043, .058)
    weights.set([1 - lower, lower, 0, 0], i * 4)
    indices[i * 4 + 1] = 1
  }
  geometry.setAttribute('skinWeight', new Float32BufferAttribute(weights, 4))
  geometry.setAttribute('skinIndex', new Uint16BufferAttribute(indices, 4))
  const cloth = new SkinnedMesh(geometry, material)
  cloth.name = `Stoffaermel_${label}`
  cloth.boundingSphere = new Sphere(new Vector3(), .354 + .113 * size)
  arm.add(cloth)
  arm.updateWorldMatrix(true, true)
  cloth.bind(new Skeleton([arm, forearm]))
}

export function wearViewSleeve(mesh: PixelMesh, primary: number, trim: number, wrist: Gear, chest?: Gear) {
  const seam = chest?.piece ? dyes[chest.secondary][1] : shade(primary, .78).getHex()
  const template = wrist.piece ? underCuff(sleeveMeshes.viewSleeve, y => 1 - MathUtils.smoothstep(y, .087, .151)) : sleeveMeshes.viewSleeve
  mesh.sculpt(template, [0, 0, 0], [-1, 1, 1], clothColors(primary, seam, trim), 'cloth', true)
}

export function wearBuckleCuff(fit: ArmorFit) {
  fit.sculpt(sleeveMeshes.buckleCuff, clothColors(fit.primary, fit.secondary, fit.trim), true)
  fit.inlay([-.113, .104, .217, .382], .585)
}
