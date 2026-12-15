import { noise, shade, tint } from 'slop3.js/materials/patterns'
import type { DecorationFinish } from './expedition-finishes'

export const necropolisFinishes = {
  moonIvory: ({ u, v, color, id }) => {
    const fibre = noise(u, v, 6, id)
    const vein = Math.max(0, 1 - 8 * Math.abs(Math.sin(Math.PI * (v + u * .5 + fibre))))
    return { color: shade(color, fibre * 19 - vein * 30), height: .61 - vein * .09,
      emission: .45 + fibre * .09 - vein * .11, roughness: .68 }
  },
  amethystVault: ({ u, v, color, id }) => {
    const row = Math.floor(v * 2)
    const seam = (u + row * .5) % 1
    const mortar = seam < .045 || (v * 2) % 1 < .07
    const crystal = noise(u, v, 18, id)
    const glow = mortar ? .035 : .21 + crystal * .21
    return { color: shade(color, mortar ? -44 : crystal * 22 - 11), height: mortar ? .25 : .67,
      emission: glow, roughness: .8 }
  },
  graveBrine: ({ u, v, id, color }) => {
    const drift = noise(u, v, 3, id)
    const eddy = Math.sin(2 * Math.PI * (v * 2 + drift + .2 * Math.sin(u * 2 * Math.PI)))
    return { color: tint(color, [178, 239, 46], .3 + .26 * eddy + drift * .38),
      emission: .72 + drift * .19 + eddy * .09, roughness: .31, height: .43 + eddy * .04 }
  },
  mourningSilk: ({ u, v, color }) => {
    const fold = Math.sin(u * Math.PI * 4) * 12
    const diamond = Math.abs(u - .5) * .75 + Math.abs(v - .5)
    const brocade = Math.abs(diamond - .29) < .025 || Math.abs(u - .5) > .43
    return { color: shade(brocade ? [134, 130, 68] : color, fold), height: .49 + fold * .009, roughness: .87, emission: brocade ? .37 : .17 + fold / 160 }
  },
  skullStone: ({ u, v, color, id }) => {
    const x = Math.abs(u - .5), y = v - .55
    const brow = (x / .38) ** 2 + (y / .35) ** 2 < 1
    const jaw = x < .21 && v > .12 && v < .49
    const socket = ((x - .15) / .085) ** 2 + ((v - .51 - x * .12) / .08) ** 2 < 1
    const cut = socket || (x < .043 && v > .32 && v < .44) || (jaw && v < .24 && Math.cos(u * 75) > .6)
    const grit = (noise(u, v, 38, id) - .5) * 23
    return { color: shade(cut ? [39, 49, 49] : brow || jaw ? color : [72, 61, 85], grit),
      height: cut ? .21 : brow || jaw ? .81 : .38, roughness: .79, emission: cut ? 0 : brow || jaw ? .28 : .045 }
  },
  boneCarving: ({ u, v, edge, id, color }) => {
    const x = Math.abs(u - .5)
    const rib = Math.min(Math.abs(v - .28 - x * .64), Math.abs(v - .55 - x * .64))
    const carving = (rib < .035 && x < .34) || x < .033 || Math.abs(edge - .07) < .024
    const patina = (noise(u, v, 16, id) - .5) * 27
    return { color: shade(color, patina + (carving ? 34 : -34)), height: carving ? .76 : .32, roughness: .83 }
  },
  witchlight: ({ u, v, edge, id, color }) => {
    const x = Math.abs(u - .5), y = Math.abs(v - .5)
    const inner = x * .96 + y * .66
    const seam = Math.min(Math.abs(x - y * .54), Math.abs(inner - .31))
    const lead = seam < .022 || edge < .048
    const glow = lead ? 0 : Math.max(.16, .85 - inner * 1.45 + noise(u, v, 8, id) * .25)
    return { color: tint(shade(color, lead ? -55 : -35), [139, 252, 210], glow),
      emission: glow, height: lead ? .67 : .44, roughness: .34 }
  },
  runicInlay: ({ u, v, edge, id, color }) => {
    const x = Math.abs(u - .5), y = Math.abs(v - .5)
    const stroke = (x < .025 && y < .32) || Math.abs(x + y - .32) < .025 && y < .17
    const grain = (noise(u, v, 19, id) - .5) * 25
    return { color: shade(color, grain + (edge < .036 ? -38 : stroke ? 57 : 0)),
      height: edge < .036 ? .27 : stroke ? .47 : .61, roughness: .81 }
  },
} satisfies Record<string, DecorationFinish>
