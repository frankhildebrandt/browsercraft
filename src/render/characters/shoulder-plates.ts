import { plateShape } from './armor-fit'
import type { ArmorFit } from './armor-fit'
import { folkShoulder } from './folk-armor'
import type { ArmorStyle } from './folk-plate'
import { shade } from './pixel-mesh'

export function shoulderLamellar(fit: ArmorFit, style: ArmorStyle) {
  folkShoulder(fit, style)
  for (const [row, y] of [-.55, -.32].entries()) {
    fit.plate(plateShape.lame, [.17, y, 1.08 - row * .07, .29], [-.45 + row * .07, .47 + row * .04, .65 + row * .046],
      row ? fit.primary : shade(fit.primary, .69), .83)
  }
  fit.rivet(.42, -.327, .70, .11)
}

export function shoulderScales(fit: ArmorFit, style: ArmorStyle) {
  fit.plate(plateShape.wing, [.37, .13, 1.51, .78], [-.53, .33, .64], fit.primary, .85)
  for (const [row, y] of [-.44, -.16, .14].entries()) {
    for (const [column, x] of [-.01, .33, .64].entries()) {
      const face = .70 + row * .082 - column * .043
      const color = shade(fit.primary, .71 + row * .15 + column * .027)
      fit.plate(plateShape[style.insignia], [x + row * .039, y + column * .066, .50, .49],
        [-.46 + row * .08, face - .12, face], color, .78)
    }
  }
  fit.inlay([.38, .205, .205, .19], .821)
  fit.rivet(.367, -.163, .749, .14)
  fit.plate(plateShape.wing, [.60, .369, 1.04, .127], [-.32, .47, .87], fit.trim, .83)
}

export function shoulderBraces(fit: ArmorFit, style: ArmorStyle) {
  for (const [row, y] of [-.20, .158].entries()) {
    const face = .75 - row * .011
    fit.plate(plateShape.slab, [.07, y, .96, .205], [-.56 + row * .006, .49, face], fit.primary, .84)
    fit.inlay([.10, y, .44, .123], face)
  }
  fit.plate(plateShape[style.insignia], [.05, -.016, .25, .53], [-.43, .64, .86], fit.trim, .74)
}

export function shoulderCrest(fit: ArmorFit, style: ArmorStyle) {
  fit.plate(plateShape.slab, [.25, -.017, 1.35, .69], [-.57, .39, .64], shade(fit.primary, .72))
  fit.plate(plateShape[style.insignia], [.37, .413, 1.53, .94], [-.50, .37, .81], fit.primary, .81)
  fit.plate(plateShape[style.crest[0]], [.57, .91, .84, 1.21], [-.33, .22, .75], shade(fit.primary, 1.23), .74)
  fit.plate(plateShape.spur, [.68, 1.10, .49, .77], [-.18, .41, .84], fit.trim, .62)
  fit.plate(plateShape[style.insignia], [.34, .375, .26, .34], [.60, .77, .97], fit.trim, .82)
  fit.inlay([.58, .372, .26, .28], .81)
}

export function shoulderShield(fit: ArmorFit, style: ArmorStyle) {
  fit.plate(plateShape.shield, [.33, .013, 1.79, 1.66], [-.54, .49, .78], fit.trim, .88)
  fit.plate(plateShape[style.insignia], [.36, .01, 1.45, 1.36], [-.43, .61, .962], fit.primary, .86)
  fit.plate(plateShape.shield, [.38, .022, .41, .69], [.68, .81, 1.08], shade(fit.primary, 1.34), .79)
  fit.inlay([.30, .022, .205, .34], 1.08)
  fit.rivet(.75, .16, .96, .137)
}
