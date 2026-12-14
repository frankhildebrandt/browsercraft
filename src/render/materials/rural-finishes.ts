import { cells, field, fraction, noise, shade, tint } from 'slop3.js/materials/patterns'
import type { DecorationFinish } from './expedition-finishes'

export const ruralFinishes = {
  splitShingles: ({ u, v, color, id }) => {
    const row = Math.floor(v * 4)
    const column = u * 7 + (row % 2) * .5
    const side = fraction(column)
    const lap = fraction(v * 4)
    const split = field(u, v, 59, 5, id)
    const piece = field((Math.floor(column) + .5) / 7, (row + .5) / 4, 7, 4, id)
    const joint = side < .055 || lap < .065
    const tone = (piece - .5) * 55 + (split - .5) * 22 + lap * 12
    return { color: shade(color, joint ? -29 : tone), height: joint ? .27 : .45 + lap * .24, roughness: .88 }
  },
  paintedPanel: ({ u, v, color, edge, id }) => {
    const rail = Math.min(v, 1 - v) < .11
    const grain = (rail ? field(u, v, 3, 54, id) : field(u, v, 54, 3, id)) - .5
    const moulding = Math.min(Math.abs(edge - .105), Math.abs(edge - .145))
    const highlight = Math.min(u, 1 - v) < Math.min(1 - u, v)
    const line = Math.abs(edge - .205) < .009
    const dye = line ? tint(color, [248, 222, 160], .54) : color
    const bevel = moulding < .016 ? (highlight ? 28 : -32) : edge < .035 ? -29 : 0
    return { color: shade(dye, grain * 19 + bevel), height: edge < .035 ? .34 : edge < .14 ? .68 : .51, roughness: .77 }
  },
  barnBoards: ({ u, v, color, id }) => {
    const board = fraction(u * 4)
    const batten = board < .12
    const joint = board > .96 || Math.abs(board - .12) < .025
    const grain = field(u, v, 58, 3, id) - .5
    return { color: shade(color, grain * 32 + (batten ? 13 : joint ? -40 : 0)),
      height: batten ? .76 : joint ? .32 : .51, roughness: .82 }
  },
  auroraWeave: ({ u, v, color }) => {
    const yarn = Math.sin(u * 64 * Math.PI) * Math.cos(v * 64 * Math.PI)
    const step = Math.abs(Math.floor(u * 16) + .5 - 8) / 16
    const stripe = v - step * .72
    const mint = stripe > .19 && stripe < .36
    const violet = stripe > .39 && stripe < .48
    const diamond = Math.abs(Math.abs(u - .5) + Math.abs(v - .70) - .12) < .024
    const stitch = Math.floor(u * 32) % 4 < 2 && Math.abs(v - .09) < .014
    const hem = Math.abs(v - .035) < .013 || Math.abs(v - .965) < .013
    let dye = color
    if (mint) dye = [117, 244, 205]
    else if (violet) dye = [187, 139, 218]
    else if (hem || stitch || diamond) dye = [239, 191, 107]
    return { color: shade(dye, yarn * 19), height: .49 + yarn * .13, roughness: .93, emission: mint ? .52 : 0 }
  },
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
