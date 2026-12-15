import { fraction, noise, shade, tint } from 'slop3.js/materials/patterns'
import type { DecorationFinish } from './expedition-finishes'

const seam = (p: number) => Math.min(fraction(p), 1 - fraction(p))

export const crownFinishes = {
  brokenCrown: ({ u, v, color, id }) => {
    const row = Math.floor(v * 3)
    const grout = Math.min(seam(u * 2 + row * .5), seam(v * 3))
    const chip = noise(u, v, 31, id)
    const moss = Math.max(0, (noise(u, v, 8, id * 2) - .38) * 1.28 + v * .18)
    return { color: tint(shade(color, grout < .067 ? -39 : (chip - .5) * 29), [75, 99, 56], moss),
      height: grout < .067 ? .27 : .58 + chip * .15, roughness: .93 }
  },
  courtSetts: ({ u, v, color, id }) => {
    const row = Math.floor(v * 3)
    const column = Math.floor(u * 3 + row * .5)
    const cut = Math.min(seam(u * 3 + row * .5), seam(v * 3)) < .07
    const grit = noise(u, v, 21, id)
    return { color: shade(color, cut ? -38 : ((row + column) % 2 ? 24 : -7) + (grit - .5) * 28),
      height: cut ? .32 : .54 + grit * .12, roughness: .82 }
  },
  brambleBadge: ({ u, v, color, edge }) => {
    const x = Math.abs(u - .5)
    const outline = Math.abs(Math.hypot(x * 1.11, v - .52) - .33) < .031
    const branch = x < .031 && v > .24 && v < .78
    const thorns = Math.abs(v - .57 + x * .96) < .03 && x < .25 || Math.abs(v - .48 - x * .58) < .022 && x < .19
    const trim = Math.abs(edge - .064) < .018
    const motif = branch || thorns || outline
    return { color: motif ? tint(color, [190, 153, 91], .74) : shade(color, trim ? 15 : -19),
      height: motif ? .77 : trim ? .66 : .42, roughness: .64 }
  },
  wardLight: ({ u, v, color, id }) => {
    const frame = v < .16 || v > .83 || u < .125 || u > .87 || Math.abs(u - .5) < .055
    const grain = noise(u, v, 12, id)
    const glow = Math.max(.18, .86 - Math.hypot((u - .5) * .8, v - .52) + grain * .08)
    return { color: frame ? shade(color, grain * 30 - 16) : tint(color, [250, 197, 126], glow),
      height: frame ? .71 : .46, roughness: .53, emission: frame ? 0 : glow }
  },
} satisfies Record<string, DecorationFinish>
