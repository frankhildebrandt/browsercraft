import { plateShape } from './armor-fit'
import type { ArmorFit } from './armor-fit'
import { folkShoulder } from './folk-armor'
import type { ArmorStyle } from './folk-plate'
import { shade } from './pixel-mesh'
import { wardrobeMeshes } from './wardrobe-mesh-data'

export function shoulderLamellar(fit: ArmorFit, style: ArmorStyle) {
  folkShoulder(fit, style)
  for (const [row, y] of [-.55, -.32].entries()) {
    fit.plate(plateShape.lame, [.17, y, 1.08 - row * .07, .29], [-.45 + row * .07, .47 + row * .04, .65 + row * .046],
      row ? fit.primary : shade(fit.primary, .69), .83)
  }
  fit.rivet(.42, -.327, .70, .11)
}

export function shoulderScales(fit: ArmorFit, style: ArmorStyle) {
  fit.sculpt(wardrobeMeshes.pauldron, [shade(fit.primary, .51), fit.primary, fit.secondary, shade(fit.primary, 1.27)])
  fit.plate(plateShape[style.insignia], [.15, .449, .26, .29], [.58, .73, .82], fit.trim, .88)
  fit.inlay([.15, .449, .14, .15], .82)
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
