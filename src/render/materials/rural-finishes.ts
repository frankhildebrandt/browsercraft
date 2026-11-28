import type { DecorationFinish } from './expedition-finishes'
import { cells, noise, shade, tint } from './pattern'

export const ruralFinishes = {
  trailStones: ({ u, v, id, color }) => {
    const stone = cells(u, v, 6, id)
    const side = stone.boundary - (stone.id < .24 ? .26 : .09)
    const grit = (noise(u, v, 53, id) - .5) * 26
    const dust = shade([106, 88, 64], grit)
    const rock = shade(color, grit + (stone.id - .5) * 48)
    return { color: tint(dust, rock, side * 14), height: side < 0 ? .33 : .53 + Math.min(.12, side), roughness: .96 }
  },
  millFurrows: ({ u, v, color, id }) => {
    const radius = Math.hypot(u - .5, v - .5)
    const angle = Math.atan2(v - .5, u - .5)
    const furrow = radius > .08 && Math.cos(angle * 9 - radius * 22) > .88
    const grit = (noise(u, v, 39, id) - .5) * 30
    return { color: shade(color, grit - (furrow ? 41 : 0)), height: furrow ? .23 : .67, roughness: .92 }
  },
  breadCrust: ({ u, v, color, id }) => {
    const slit = Math.abs(v - .5) < .18 && Math.cos((u + v * .48) * Math.PI * 8) > .91
    const bubbles = (noise(u, v, 34, id) - .5) * 64
    return { color: shade(color, bubbles + (slit ? 50 : -5)), height: slit ? .33 : .61, roughness: .88 }
  },
} satisfies Record<string, DecorationFinish>
