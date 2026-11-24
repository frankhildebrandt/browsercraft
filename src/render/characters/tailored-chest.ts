import type { ArmorFit } from './armor-fit'
import { chestMeshes } from './chest-mesh-data'
import { shade } from './pixel-mesh'

export type TailoredChest = keyof typeof chestMeshes

export function isTailoredChest(cut: string | undefined): cut is TailoredChest {
  return cut === 'wrapCoat' || cut === 'scaleCuirass'
}

/** Dye the fitted surfaces and place the emblem on the front closure. */
export function wearTailoredChest(fit: ArmorFit, cut: TailoredChest) {
  fit.sculpt(chestMeshes[cut], [
    shade(fit.primary, .55), fit.primary, shade(fit.primary, 1.26),
    fit.secondary, fit.trim, shade(fit.secondary, .65),
  ])
  if (cut === 'wrapCoat') fit.inlay([-.255, .007, .159, .178], .55)
  else fit.inlay([0, .289, .157, .099], .878)
}
