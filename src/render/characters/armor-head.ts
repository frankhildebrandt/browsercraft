import { ArmorFit, plateShape } from './armor-fit'
import type { Gear } from '../../characters/wardrobe'
import type { HeadwearFit } from './tailored-headwear'
import { folkArmorStyles } from './folk-armor-styles'
import { strikePlates } from './folk-plate'
import { shade } from './pixel-mesh'

/** Keep the face open between the brow plate and the cheek guards. */
export function headArmor(head: HeadwearFit, gear: Gear) {
  const { mesh, width, height, depth, anatomy } = head
  const y = height * (anatomy === 'spore' ? 1.31 : .91)
  const style = folkArmorStyles[anatomy]
  const fit = new ArmorFit(mesh, gear, [0, y, -.008], [width, height, depth], { finish: style.finish })
  fit.box(0, .07, -.09, 1.085, .41, .96, shade(fit.primary, .62))
  fit.plate(plateShape.shield, [0, .10, 1.102, .49], [.04, .55, .77], fit.primary, .79)
  fit.inlay([0, .13, .49, .205], .77)
  for (const side of [-1, 1]) {
    fit.rivet(side * .336, .108, .77, .093)
    fit.plate(plateShape[style.cheeks], [side * .461, -.155, .215, fit.heavy ? .57 : .37], [0, .41, .63], shade(fit.primary, .87))
  }
  strikePlates(fit, [style.crest])
  if (fit.heavy) {
    fit.plate(plateShape.keel, [0, -.13, .126, .40], [.63, .76, .88], shade(fit.primary, 1.25))
  } else {
    fit.plate(plateShape[style.cheeks], [0, .305, .75, .29], [-.36, .37, .62], shade(fit.primary, 1.18))
  }
}
