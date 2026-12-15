import { fraction, noise, shade, tint } from 'slop3.js/materials/patterns'
import type { DecorationFinish } from './expedition-finishes'

const seam = (value: number) => Math.min(fraction(value), 1 - fraction(value))

export const steppeFinishes = {
  limestoneRib: ({ u, v, id, color }) => {
    const voids = noise(u, v, 27, id)
    const growth = Math.sin((u * 5 + Math.sin(v * 5) * .36) * 2 * Math.PI)
    const cut = Math.max(0, growth - .64)
    return { color: shade(color, (voids - .46) * 48 - cut * 76), height: .6 + voids * .13 - cut * .54, roughness: .88 }
  },
  springMosaic: ({ u, v, id, color }) => {
    const joint = Math.min(seam(u * 4 + Math.floor(v * 4) * .5), seam(v * 4))
    const crest = Math.abs(Math.sin((u * 1.9 - v * 1.4) * 2 * Math.PI))
    const patina = noise(u, v, 16, id)
    return { color: joint < .048 ? shade(color, -53) : tint(color, [159, 182, 132], crest ** 3 * .72 + patina * .12),
      height: joint < .048 ? .28 : .62 + patina * .09, roughness: .43 }
  },
  saltCrystal: ({ u, v, id, color, edge }) => {
    const frame = edge < .085 || Math.abs(u - .5) < .035
    const crystal = noise(u, v, 11, id) * .72 + Math.max(0, 1 - Math.abs(v - .46) * 2) * .28
    return { color: frame ? shade(color, -55) : tint(color, [164, 230, 224], crystal),
      emission: frame ? 0 : .27 + crystal * .69, height: frame ? .73 : .44, roughness: .46 }
  },
  wovenSteppe: ({ u, v, id, color }) => {
    const weave = Math.sin(u * 230) * Math.cos(v * 210)
    const stripe = Math.abs(fraction((v + .16 * u) * 2.4) - .5) < .09
    return { color: shade(stripe ? tint(color, [206, 177, 127], .64) : color, weave * 13 + (noise(u, v, 6, id) - .5) * 18),
      height: .53 + weave * .11, roughness: .94 }
  },
} satisfies Record<string, DecorationFinish>
