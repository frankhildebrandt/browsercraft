import { noise, shade, tint } from 'slop3.js/materials/patterns'
import type { DecorationFinish } from './expedition-finishes'

export const citadelFinishes = {
  blackfrostPlate: ({ u, v, id, color, edge }) => {
    const grain = noise(u, v, 23, id)
    const rib = Math.abs(Math.abs(u - .5) - .68 * Math.abs(v - .23))
    const rivet = Math.hypot(Math.min(u, 1 - u) - .104, Math.min(v, 1 - v) - .104) < .04
    const rolled = rib < .035 || rivet
    return { color: shade(color, (grain - .5) * 22 + (rolled ? 34 : edge < .04 ? -19 : 0)),
      roughness: rolled ? .37 : .66, height: rolled ? .75 : edge < .04 ? .32 : .52 }
  },
  rimePrism: ({ u, v, id, color }) => {
    const grain = noise(u, v, 8, id)
    const seam = Math.abs(Math.sin(Math.PI * (u * 1.8 + v * .6 + .18 * grain)))
    const facet = .3 + .3 * u + .14 * v + grain * .21
    const glow = facet + Math.max(0, 1 - seam * 13) * .16
    return { color: tint(shade(color, (grain - .5) * 22), [171, 238, 252], glow * .72),
      emission: glow * .70, height: .51 + facet * .20, roughness: .27 }
  },
} satisfies Record<string, DecorationFinish>
