import { ArmorFit } from './armor-fit'
import type { Gear } from '../../characters/wardrobe'
import type { Vec3 } from '../../world/grid'
import { legMeshes } from './leg-mesh-data'
import { shade } from './pixel-mesh'
import type { Finish, PixelMesh } from './pixel-mesh'
import { upperLegLength } from './rig-dimensions'

export type TailoredLeg = 'trailPad' | 'scaleLeg'

export function isTailoredLeg(cut: string | undefined): cut is TailoredLeg {
  return cut === 'trailPad' || cut === 'scaleLeg'
}

const kneeScale = (size: number): Vec3 => [.212 * size, .238, .211 * size]

/** The two cloth forms overlap behind the knee as the lower leg rotates into a stride. */
export function fitLegCloth(thigh: PixelMesh, calf: PixelMesh, size: number, color: number, finish: Finish = 'cloth') {
  const fit = kneeScale(size)
  const swatches = [shade(color, .70), color, shade(color, 1.135)]
  thigh.sculpt(legMeshes.breeches, [0, -upperLegLength, 0], fit, swatches, finish, true)
  calf.sculpt(legMeshes.kneeCuff, [0, 0, 0], fit, swatches, finish, true)
}

/** The bare or trousered lower leg; hooved folk show a furred hock unless another finish is given. */
export function fitCalf(calf: PixelMesh, size: number, color: number, hoof: boolean, finish: Finish = hoof ? 'hair' : 'skin') {
  const swatches = [shade(color, .67), color, shade(color, 1.14)]
  calf.sculpt(hoof ? legMeshes.hock : legMeshes.calf, [0, 0, 0], kneeScale(size), swatches, finish, true)
}

export function fitClovenHoof(foot: PixelMesh, size: number, skin: number) {
  foot.sculpt(legMeshes.hoof, [0, 0, 0], kneeScale(size),
    [shade(skin, .28), shade(skin, .43), shade(skin, .56)])
}

export function fitLegProtection(thigh: PixelMesh, cup: PixelMesh, calf: PixelMesh, cut: TailoredLeg, gear: Gear, size: number, side: number) {
  const dimensions = kneeScale(size)
  const placement = { mirror: side, finish: cut === 'scaleLeg' ? 'metal' : 'matte' } as const
  const upper = new ArmorFit(thigh, gear, [0, -upperLegLength, 0], dimensions, placement)
  const knee = new ArmorFit(cup, gear, [0, 0, 0], dimensions, placement)
  const shin = new ArmorFit(calf, gear, [0, 0, 0], dimensions, placement)
  wearTailoredLeg(upper, knee, shin, cut)
}

/** The pieces can also be drawn as a single fixture by the general gear renderer. */
export function wearTailoredLeg(upper: ArmorFit, knee: ArmorFit, shin: ArmorFit, cut: TailoredLeg) {
  const leather = cut === 'trailPad'
  const colors = [shade(upper.primary, .55), upper.primary, shade(upper.primary, 1.27), upper.secondary, upper.trim]
  upper.sculpt(leather ? legMeshes.trailUpper : legMeshes.scaleUpper, colors)
  shin.sculpt(leather ? legMeshes.trailLower : legMeshes.scaleLower, colors)
  knee.sculpt(leather ? legMeshes.trailKnee : legMeshes.scaleKnee, colors)
  if (leather) knee.inlay([0, .013, .39, .277], .769)
  else knee.inlay([0, .036, .349, .263], .853)
}
