import { Float32BufferAttribute, MathUtils } from 'three'
import type { Mesh } from 'three'
import { bodyGearVariant } from '../../characters/body-gear-catalog'
import type { Gear } from '../../characters/wardrobe'
import type { Vec3 } from '../../world/grid'
import { ArmorFit } from './armor-fit'
import type { CharacterBuild } from './character-build'
import type { MotionPose } from './motion-pose'
import { PixelMesh, shade } from './pixel-mesh'
import { waistMeshes } from './waist-mesh-data'

export const apronMeshName = 'Schuerzenstoff'
export type TailoredWaist = 'pouchBelt' | 'hipApron' | 'workApron'

export const isApron = (cut: string | undefined) => cut === 'hipApron' || cut === 'workApron'

export function isTailoredWaist(cut: string | undefined): cut is TailoredWaist {
  return cut === 'pouchBelt' || isApron(cut)
}

/** Keep the wrap over the coat and the loose fabric attached to the pelvis. */
export function fitWaist(cut: TailoredWaist, gear: Gear, chest: Gear, build: CharacterBuild) {
  const chestCut = bodyGearVariant('chest', chest.piece)?.id
  const wraps = chestCut === 'wrapCoat'
  const plates = chestCut === 'scaleCuirass'
  const width = Math.max(build.waist + .025, build.hips * .83, wraps ? build.chest * 1.066 : plates ? build.chest : 0)
  const depth = Math.max(build.waistDepth * 1.19, wraps ? build.chestDepth + .045 : plates ? build.chestDepth * 1.20 : 0)
  const dimensions: Vec3 = [width, .244, depth]
  const origin: Vec3 = [0, .964, .007]
  const material = { finish: 'matte' } as const
  const waist = new PixelMesh()
  const cloth = cut === 'pouchBelt' ? waist : new PixelMesh()
  wearTailoredWaist(new ArmorFit(waist, gear, origin, dimensions, material),
    new ArmorFit(cloth, gear, origin, dimensions, material), cut)
  const fastener = waist.mesh()
  fastener.name = cut === 'pouchBelt' ? 'Taschenschaerpe' : 'Schuerzengurt'
  if (cut === 'pouchBelt') return [fastener]
  const panel = cloth.mesh()
  panel.name = apronMeshName
  addApronFlex(panel, width)
  return [fastener, panel]
}

export function wearTailoredWaist(waist: ArmorFit, cloth: ArmorFit, cut: TailoredWaist) {
  const swatches = [shade(waist.primary, .66), waist.primary, shade(waist.primary, 1.16), waist.secondary, waist.trim]
  if (cut === 'pouchBelt') {
    waist.sculpt(waistMeshes.pouchSash, swatches, true)
    const leather = [shade(waist.primary, .39), shade(waist.primary, .82),
      shade(waist.primary, 1.25), shade(waist.secondary, .72), waist.trim]
    waist.sculpt(waistMeshes.pouch, leather)
    waist.inlay([-.254, .039, .170, .141], .659)
    return
  }
  const split = cut === 'workApron'
  waist.sculpt(split ? waistMeshes.workTies : waistMeshes.apronTies, swatches, true)
  cloth.sculpt(split ? waistMeshes.workApron : waistMeshes.hipApron, swatches, true)
  cloth.inlay([split ? .164 : .002, -.293, .165, .121], .848)
}

function addApronFlex(mesh: Mesh, width: number) {
  const { geometry } = mesh
  const { position } = geometry.attributes
  const lift = new Float32Array(position.count * 3), swing = new Float32Array(position.count * 3)
  const lap = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    const flex = MathUtils.smoothstep(.94 - y, 0, .116)
    if (!flex) continue
    const side = position.getX(i) / width
    lift.set([side * .028 * flex, .040 * flex, .145 * flex], i * 3)
    swing.set([width * .115 * flex, side * .021 * flex, side * .023 * flex], i * 3)
    // Nearly horizontal thighs carry the cloth upward onto the lap.
    const drape = MathUtils.smoothstep(.94 - y, 0, .057)
    const hemDrop = Math.max(0, .899 - y) * .18
    lap.set([side * .014 * drape, (.968 - y - hemDrop) * drape, .077 * drape], i * 3)
  }
  geometry.morphTargetsRelative = true
  geometry.morphAttributes.position = [new Float32BufferAttribute(lift, 3), new Float32BufferAttribute(swing, 3),
    new Float32BufferAttribute(lap, 3)]
  mesh.updateMorphTargets()
}

/** Give the advancing thigh room while leaving the upper gathers on the waist. */
export function apronPose({ limbs }: MotionPose) {
  const [a, b] = limbs
  const kneeRise = Math.max(-a.thigh[0], -b.thigh[0])
  const lap = MathUtils.smoothstep(Math.min(-a.thigh[0], -b.thigh[0]), .83, 1.20)
  return [
    MathUtils.smoothstep(kneeRise, .16, 1.05) * (1 - lap * .35),
    MathUtils.clamp((b.thigh[0] - a.thigh[0]) * .20, -.28, .28) * (1 - lap),
    lap,
  ] as const
}
