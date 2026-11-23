import { noise, shade, tint } from './pattern'
import type { DecorationFinish } from './expedition-finishes'

export const necropolisFinishes = {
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
