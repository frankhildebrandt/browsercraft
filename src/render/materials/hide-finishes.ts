import { field, fraction, shade, tint, type RGB } from 'slop3.js/materials/patterns'
import type { DecorationFinish } from './expedition-finishes'

const charcoal: RGB = [61, 44, 37]
const turquoise: RGB = [79, 163, 153]
const bone: RGB = [230, 205, 154]

export const hideFinishes = {
  lacedHide: ({ u, v, color, id }) => {
    const fold = field(u, v, 4, 2, id)
    const seam = u - .13 - .13 * v - .025 * Math.sin(v * 6.28)
    const stitch = fraction(v * 5 + seam * 4)
    const cord = Math.abs(seam) < .085 && Math.abs(stitch - .5) < .07
    const hole = Math.abs(Math.abs(seam) - .071) < .021 && Math.abs(stitch - .5) < .15
    const lap = Math.abs(seam) < .018
    const skin = shade(color, (fold - .5) * 39 + (seam < 0 ? -5 : 4))
    return { color: cord ? tint(skin, bone, .64) : hole || lap ? tint(skin, charcoal, .72) : skin,
      height: cord ? .72 : hole || lap ? .3 : .48 + fold * .12, roughness: .94 }
  },
  paintedHem: ({ u, v, color }) => {
    const diamond = Math.abs(u - .5) * 1.55 + Math.abs(v - .5)
    const stripe = Math.abs(v - .5)
    const paint = stripe > .41 || diamond < .17 ? turquoise :
      stripe > .35 || Math.abs(diamond - .36) < .072 ? charcoal : color
    const grain = field(u, v, 55, 15, 332) - .5
    return { color: shade(paint, grain * 32), height: .53 + grain * .09, roughness: .9 }
  },
  paintedCedar: ({ u, v, color }) => {
    const x = Math.abs(2 * u - 1)
    const wing = v - .18 - x * .48
    const feather = Math.abs(fraction(wing * 3) - .5)
    const notch = Math.abs(x - .73 + Math.sin(v * 6.28) * .17)
    const incised = notch < .055 || feather < .06 && wing > 0 && wing < .65
    const pigment = incised ? charcoal : notch < .18 ? bone :
      wing > 0 && wing < .65 ? turquoise : color
    const grain = field(u, v, 36, 5, 418) - .5
    return { color: shade(pigment, grain * 37), height: incised ? .32 : .59 + grain * .14, roughness: .83 }
  },
  carvedEye: ({ u, v, color }) => {
    const x = Math.abs(2 * u - 1), y = (v - .49) * 2
    const eye = Math.abs(y) + x ** 1.65 * .69
    const brow = Math.abs(y - .56 + x * .24) < .13
    const iris = Math.hypot(u - .5, v - .49)
    const paint = iris < .112 ? charcoal : eye < .38 ? bone : eye < .55 ? turquoise :
      eye < .65 || brow ? charcoal : color
    const grain = field(u, v, 35, 4, 109) - .5
    return { color: shade(paint, grain * 34), height: eye < .55 ? .46 : brow ? .83 : .65, roughness: .81 }
  },
} satisfies Record<string, DecorationFinish>
