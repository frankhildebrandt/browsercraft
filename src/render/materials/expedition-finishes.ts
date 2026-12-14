import { cells, fraction, noise, shade, tint } from 'slop3.js/materials/patterns'
import type { RGB, Sample } from 'slop3.js/materials/patterns'

export interface DecorationFace { u: number; v: number; id: number; color: RGB; edge: number }
export type DecorationFinish = (face: DecorationFace) => Sample

export const expeditionFinishes = {
  coral: ({ u, v, id, color }) => {
    const p = cells(u, v, 11, id)
    const pore = p.radius < .18
    return { color: shade(color, pore ? -52 : p.id * 30 + Math.sin(v * 74) * 8),
      height: pore ? .22 : .66, roughness: .78 }
  },
  polyps: ({ u, v, color }) => {
    const opening = Math.hypot(u - .5, v - .5)
    return { color: shade(color, opening < .29 ? -62 : opening < .38 ? 38 : 7),
      height: opening < .29 ? .24 : .67, roughness: .8 }
  },
  shell: ({ u, v, color, edge }) => {
    const fan = Math.atan2(v - .83, u - .5)
    const ridges = Math.cos(fan * 34) ** 2
    const band = Math.abs(Math.hypot(u - .5, v - .83) * 15 % 1 - .5)
    const raised = edge > .04 && ridges > .5
    return { color: shade(color, (raised ? 22 : -24) + band * 24), height: raised ? .73 : .39, roughness: .64 }
  },
  rope: ({ u, v, color }) => {
    const twist = Math.cos((u * 24 + v * 15) * Math.PI)
    const loop = fraction(Math.hypot(u - .5, v - .5) * 12)
    return { color: shade(color, loop < .15 ? -42 : twist * 20), height: .58 + twist * .15, roughness: .94 }
  },
  fungus: ({ u, v, id, color }) => {
    const gill = Math.cos(u * 108 + noise(u, v, 7, id) * 3)
    const ring = Math.cos(Math.hypot(u - .50, v - .44) * 85)
    return { color: v > .72 ? shade([207, 174, 113], gill * 17) : shade(color, 10 + ring * 23),
      height: .59 + ring * .09, roughness: .84 }
  },
  compass: ({ u, v, edge, color }) => {
    const x = Math.abs(u - .5), z = Math.abs(v - .5)
    const radius = Math.hypot(x, z), long = Math.max(x, z), short = Math.min(x, z)
    const needle = long + short * 4 < .40
    const diagonals = Math.abs(x - z) < .035 && radius < .275
    const border = Math.abs(radius - .397) < .022 || edge < .031
    const mark = needle || diagonals || border
    const brass: RGB = u > .5 && v < .5 ? [240, 214, 150] : [187, 145, 87]
    const ink = needle ? brass : [201, 192, 153] as const
    return { color: mark ? tint(color, ink, .93) : shade(color, -17), height: mark ? .79 : .49, roughness: .57 }
  },
  signal: ({ u, v, edge, color }) => {
    const rail = edge < .08 || Math.abs(u - .5) < .053
    const ribs = Math.cos(v * 16 * Math.PI) * .17
    const lamp = Math.max(.34, 1 - Math.hypot(u - .5, v - .46))
    return { color: rail ? shade(color, -35) : tint([189, 60, 26], [255, 217, 114], lamp + ribs),
      height: rail ? .84 : .54 + ribs, roughness: .38, emission: rail ? 0 : lamp * .8 }
  },
} satisfies Record<string, DecorationFinish>
