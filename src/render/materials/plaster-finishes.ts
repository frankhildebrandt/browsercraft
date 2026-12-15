import { fraction, noise, shade } from 'slop3.js/materials/patterns'
import { Block as B } from '../../world/block-ids'
import type { DecorationFinish } from './expedition-finishes'

/** Carve an eight-pointed star through the lime coat into the warm iron ground. */
function star(x: number, y: number, radius: number) {
  const phi = Math.atan2(y, x)
  return Math.hypot(x, y) < radius * (.26 + .74 * Math.pow(Math.abs(Math.cos(phi * 4)), 3))
}

export const plasterFinishes = {
  limewash: ({ color, u, v, id }) => {
    const trowel = noise(u, v, 4, id) * 7 + noise(u, v, 38, id) * 6
    return { color: shade(color, trowel - 5), height: .50 + trowel * .004, roughness: .97 }
  },
  sgraffitoBraid: ({ u, v, color }) => {
    const chevron = Math.abs(fraction(u * 2) - .5)
    const cut = Math.abs(Math.abs(v - .5) - chevron * .62) < .043 || Math.abs(Math.abs(v - .5) - .43) < .026
    const seed = star(fraction(u * 2) - .5, v - .5, .13)
    return { color: cut || seed ? [126, 62, 49] : color, height: cut || seed ? .32 : .65, roughness: .96 }
  },
  plasterStar: ({ u, v, color, id }) => {
    const part = Math.floor((id - B.PlasterWing) / 2)
    const turned = (id - B.PlasterWing) % 2 === 1
    const y = (turned ? 1 - v : v) - .50, x = u - .50
    const center = part === 1
    const rosette = star(x, y + (center ? .12 : -.13), center ? .36 : .22)
    const rise = .19 * Math.cos((u + part) * Math.PI) + .07
    const scroll = Math.abs(y - rise) < .033 || Math.abs(y - rise - .10) < .014
    const twig = part === 0 && Math.abs(y + .11 - Math.abs(x + .22) * .85) < .028 && x < -.02
    const awn = part === 2 && x > .16 && x < .38 && Math.abs(y - .03 - Math.sin(x * 29) * .08) < .034
    const border = Math.abs(Math.abs(v - .5) - .46) < .025
    return { color: rosette || twig || awn || scroll || border ? [246, 222, 169] : color,
      height: rosette || twig || awn || scroll || border ? .28 : .63, roughness: .91 }
  },
} satisfies Record<string, DecorationFinish>
