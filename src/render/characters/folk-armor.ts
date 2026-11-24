import type { FolkId } from '../../characters/catalog'
import { plateShape } from './armor-fit'
import type { ArmorFit } from './armor-fit'
import { chestArmor } from './armor-torso'
import { folkChests } from './folk-chest-designs'
import { plateEngraving, strikePlates } from './folk-plate'
import type { ArmorStyle, Plate } from './folk-plate'
import { shade } from './pixel-mesh'

export function folkChest(fit: ArmorFit, id: FolkId, style: ArmorStyle) {
  const design = folkChests[id]
  if (!design) return chestArmor(fit)
  fit.box(0, 0, 0, 1.015, .97, 1.06, shade(fit.primary, .43), false)
  fit.plate(plateShape[style.insignia], [0, .071, .93, .83], [-.67, -.535, -.385], shade(fit.primary, .86))
  if (fit.heavy) {
    strikePlates(fit, design.plates)
    plateEngraving(fit, design.engraving)
    return
  }
  const plates = design.plates.map(([shape, x, y, w, h, depth, tone]): Plate =>
    [shape, x, y * .72 + .12, w, h * .72, depth, tone])
  strikePlates(fit, plates)
  const [[x, y, w, h], depth] = design.engraving
  plateEngraving(fit, [[x, y * .72 + .12, w, h * .72], depth])
  for (const [row, y] of [-.43, -.307].entries()) for (const x of [-.273, 0, .273]) {
    fit.plate(plateShape[style.insignia], [x, y, .296, .248], [.43, .62 + row * .059, .76 + row * .057], shade(fit.primary, .85 + row * .20))
  }
}

export function folkShoulder(fit: ArmorFit, style: ArmorStyle) {
  const size = (fit.heavy ? 1 : .867) * (fit.side < 0 ? style.smallerSide ?? 1 : 1)
  fit.box(.03, -.12, 0, .95, .75, 1.04, shade(fit.primary, .5), false)
  strikePlates(fit, style.shoulders, size, true)
  plateEngraving(fit, style.shoulderEngraving, size)
}

/** Repeat the folk's metal, bone or shell profile on the smaller guards and fittings. */
export function folkFitting(fit: ArmorFit, style: ArmorStyle, rise: number, depth: number) {
  const shape = plateShape[style.insignia]
  fit.plate(shape, [0, rise, .23, .40], [depth - .14, depth - .05, depth], fit.trim)
}
