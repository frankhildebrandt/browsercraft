import type { ArmorFit } from './armor-fit'
import { handMeshes } from './hand-mesh-data'
import { shade } from './pixel-mesh'

export const handWristY = -.124

export function armSwatches(skin: number) {
  return [shade(skin, .73), skin, shade(skin, 1.11), shade(skin, 1.22)]
}

export function wearGripGlove(fit: ArmorFit, gripping = false) {
  const swatches = [shade(fit.primary, .61), fit.primary, shade(fit.primary, 1.15), shade(fit.secondary, .57), fit.trim]
  fit.sculpt(gripping ? handMeshes.leatherGrip : handMeshes.leather, swatches, true)
  fit.sculpt(handMeshes.gloveTrim, swatches)
  fit.inlay([0, .158, .262, .32], .156)
}

export function wearLayeredBracer(leather: ArmorFit, metal: ArmorFit) {
  leather.sculpt(handMeshes.lining, [
    shade(leather.primary, .36), shade(leather.primary, .59), leather.primary, shade(leather.secondary, .64), leather.trim,
  ])
  metal.sculpt(handMeshes.plates, [
    shade(metal.primary, .49), metal.primary, shade(metal.primary, 1.32), metal.secondary, metal.trim,
  ])
  metal.inlay([0, .254, .245, .16], .562)
}
