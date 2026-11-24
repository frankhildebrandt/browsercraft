import { plateShape } from './armor-fit'
import type { ArmorFit } from './armor-fit'
import type { ArmorStyle } from './folk-plate'
import { shade } from './pixel-mesh'

export function shoulderDrape(fit: ArmorFit, style: ArmorStyle) {
  fit.plate(plateShape.ridge, [.07, -.22, .93, 1.05], [-.51, .39, .57], fit.primary, .84)
  fit.plate(plateShape.lame, [.09, -.60, .66, .24], [-.43, .39, .61], shade(fit.primary, .73), .86)
  fit.inlay([.09, -.224, .42, .37], .57)
  fit.plate(plateShape[style.insignia], [-.24, .057, .18, .22], [.46, .55, .648], fit.trim)
}

export function shoulderPadding(fit: ArmorFit, style: ArmorStyle) {
  fit.plate(plateShape.disc, [.105, .08, 1.07, .86], [-.56, .23, .61], fit.primary, .83)
  fit.plate(plateShape.disc, [.075, .232, .89, .48], [-.43, .33, .68], shade(fit.primary, 1.19), .80)
  fit.inlay([.10, -.082, .47, .22], .61)
  fit.plate(plateShape[style.insignia], [.34, .06, .155, .19], [.48, .57, .69], fit.trim)
}

export function shoulderFur(fit: ArmorFit, style: ArmorStyle) {
  fit.plate(plateShape.disc, [.04, .27, 1.19, .96], [-.62, .30, .67], fit.primary, .89)
  fit.plate(plateShape.disc, [.05, -.20, 1.02, .57], [-.48, .24, .58], shade(fit.primary, .75), .91)
  for (const [index, x] of [-.38, -.19, .01, .22, .42].entries()) {
    const top = .47 + .105 * Math.cos(index * 1.8)
    const tufts = index % 2 ? fit.trim : shade(fit.trim, .76)
    fit.box(x, top, .12 - .035 * index, .24, .42, .90 + .13 * Math.sin(index * 1.7), tufts)
  }
  fit.inlay([.04, .15, .47, .46], .67)
  fit.plate(plateShape[style.insignia], [.13, -.34, .19, .23], [.51, .59, .68], fit.trim)
}

export function shoulderReeds(fit: ArmorFit, style: ArmorStyle) {
  fit.plate(plateShape.fan, [.27, .25, 1.27, 1.03], [-.37, .35, .64], fit.primary, .82)
  fit.plate(plateShape.leaf, [.03, .36, .24, .89], [-.25, .45, .72], shade(fit.primary, 1.23))
  fit.plate(plateShape.leaf, [.32, .49, .24, .93], [-.23, .47, .74], fit.primary)
  fit.plate(plateShape.spur, [.58, .53, .42, 1.07], [-.15, .42, .68], shade(fit.primary, 1.17))
  fit.inlay([.29, .05, .38, .24], .64)
  fit.plate(plateShape[style.insignia], [.21, -.11, .28, .23], [.31, .51, .72], fit.trim)
}

export function shoulderBrooch(fit: ArmorFit, style: ArmorStyle) {
  fit.plate(plateShape[style.insignia], [-.10, .19, .43, .36], [-.42, .44, .64], fit.primary, .83)
  fit.inlay([-.10, .22, .20, .13], .64)
  fit.rivet(-.10, .12, .62, .18)
}

export function shoulderMantle(fit: ArmorFit, style: ArmorStyle) {
  fit.plate(plateShape.ridge, [.21, -.38, 1.36, 1.49], [-.61, .37, .61], fit.primary, .88)
  fit.plate(plateShape.lame, [.32, -.57, 1.09, .84], [-.46, .41, .66], shade(fit.primary, .85), .82)
  fit.plate(plateShape.ridge, [.18, -.83, .90, .34], [-.45, .44, .708], fit.trim, .88)
  fit.inlay([.29, -.47, .62, .39], .66)
  fit.plate(plateShape[style.insignia], [-.28, .173, .24, .32], [.45, .56, .67], fit.trim)
}

export function shoulderThorns(fit: ArmorFit, style: ArmorStyle) {
  fit.plate(plateShape.lame, [.15, -.09, .97, .49], [-.48, .31, .68], fit.primary, .84)
  for (const [index, x] of [-.23, .09, .39, .70].entries()) {
    const height = .71 + index * .154
    fit.plate(plateShape.spur, [x, height * .46, .22 + index * .032, height],
      [-.27 + index * .037, .23 + index * .061, .53 + index * .048], shade(fit.primary, 1 + index * .13))
  }
  fit.inlay([.15, -.13, .54, .20], .68)
  fit.plate(plateShape[style.insignia], [.18, .093, .22, .235], [.54, .65, .758], fit.trim)
}
