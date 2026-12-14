import { noise, shade, tint } from 'slop3.js/materials/patterns'
import type { RGB } from 'slop3.js/materials/patterns'
import type { DecorationFace, DecorationFinish } from './expedition-finishes'

function bloom({ u, v, color, id }: DecorationFace, glint: RGB, threshold: number) {
  const stripe = Math.sin(u * 16 + v * 13 + noise(u, v, 4, id) * 5)
  const speck = noise(u, v, 13, id + 22)
  const light = speck > threshold ? .68 + speck * .52 : .04 + Math.max(0, stripe - .52) * .34
  return { color: tint(shade(color, stripe * 24 - 7), glint, Math.min(1, light)),
    height: .53 + stripe * .06, roughness: .55, emission: light }
}

export const floraFinishes = {
  fronds: ({ u, v, id, color }) => {
    const fiber = Math.sin(u * 65 + v * 9 + noise(u, v, 10, id) * 2)
    return { color: shade(color, fiber * 23), roughness: .77, height: .52 + fiber * .12 }
  },
  lanternweed: face => bloom(face, [106, 255, 222], .56),
  starwort: face => bloom(face, [120, 210, 255], .55),
  moonbell: face => bloom(face, [210, 160, 255], .58),
  veil: face => bloom(face, [238, 128, 247], .61),
  glowMoss: face => bloom(face, [164, 255, 146], .67),
} satisfies Record<string, DecorationFinish>
