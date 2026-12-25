import { cells, fraction, noise, shade, tint } from 'slop3.js/materials/patterns'
import type { DecorationFinish } from './expedition-finishes'

const pairedScrolls = [[.36, .34, .18], [.65, .35, .15]] as const
const singleScroll = [[.46, .38, .23]] as const

export const discoveryFinishes = {
  dripstone: ({ u, v, color, id }) => {
    const sag = noise(u, .5, 6, id) * .16
    const ring = Math.abs(Math.sin((v + sag) * Math.PI * 9))
    const vein = noise(u, v * .2, 22, id)
    const wet = Math.max(0, noise(u, v * .35, 9, id + 3) - .62) * 2.4
    return { color: tint(shade(color, ring * 25 - 19 + (vein - .5) * 22), [226, 211, 178], wet * .5),
      height: .42 + ring * .22 + vein * .12, roughness: .74 - wet * .4 }
  },
  barleyBroth: ({ u, v, id }) => {
    const radius = Math.hypot(u - .5, v - .5)
    if (radius > .42) return { color: [155, 78, 51], height: .66, roughness: .48 }
    const grain = cells(u, v, 9, id)
    const barley = grain.radius < .23 && grain.id > .43
    const chive = noise(u, v * .55, 17, id + 2) > .67
    const color = chive ? [79, 103, 53] as const : barley ? [236, 194, 123] as const : [185, 112, 49] as const
    return { color: shade(color, noise(u, v, 24, id) * 13), height: barley ? .55 : .47, roughness: .32 }
  },
  rayCopper: ({ u, v, color, id }) => {
    const row = Math.floor(v * 2)
    const x = fraction(u * 2 + row * .5) - .5
    const rolledEdge = Math.abs(fraction(v * 2) - (.82 - 1.7 * x * x))
    const hammer = noise(u, v, 14, id) - .5
    const copper = tint(color, [173, 103, 70], Math.max(0, noise(u, v, 4, id) - .47) * 1.5)
    return { color: shade(copper, hammer * 27 + (rolledEdge < .055 ? 29 : 0)),
      height: .50 + hammer * .13 + (rolledEdge < .055 ? .19 : 0), roughness: .48 }
  },
  buoyStripe: ({ v, u, id }) => ({
    color: shade(v > .33 && v < .59 ? [243, 218, 164] : [195, 59, 38], (noise(u, v, 14, id) - .5) * 20),
    height: .55, roughness: .54,
  }),
  scrollCase: ({ u, v, color, id }) => {
    const x = fraction(u * 2), y = fraction(v * 2)
    if (Math.min(x, y, 1 - x, 1 - y) < .09) {
      return { color: shade(color, noise(u, v, 18, id) * 32), height: .83, roughness: .8 }
    }
    const label = y > .74 && Math.abs(x - .5) < .26
    if (label) return { color: u < .5 ? [176, 125, 90] : [134, 165, 150], height: .66, roughness: .8 }
    const background = shade([67, 42, 30], noise(u, v, 14, id) * 13 + 19 * y)
    const scrolls = v < .5 ? pairedScrolls : singleScroll
    for (const [cx, cy, radius] of scrolls) {
      const dx = x - cx, dy = y - cy, roll = Math.hypot(dx, dy)
      if (roll > radius) continue
      const curl = Math.cos(roll * 70 - Math.atan2(dy, dx))
      return { color: shade([216, 184, 136], curl * 26 + noise(u, v, 21, id) * 10),
        height: .56 + curl * .055, roughness: .9 }
    }
    return { color: background, height: .26, roughness: .88 }
  },
  waxLetter: ({ u, v, id }) => {
    const x = u - .5, y = v - .49
    const radius = Math.hypot(x, y)
    const seal = radius < .145 + .009 * Math.sin(Math.atan2(y, x) * 7)
    const ring = Math.abs(radius - .097) < .014
    const fold = Math.abs(y - Math.abs(x) * .75) < .023
    const fibre = (noise(u, v, 26, id) - .5) * 20
    return { color: shade(seal ? [169, 48, 39] : fold ? [143, 104, 71] : [243, 219, 171], fibre + (seal && ring ? 48 : 0)),
      height: seal ? (ring ? .89 : .76) : fold ? .38 : .51, roughness: seal ? .43 : .92 }
  },
  moldWater: ({ u, v, edge, color }) => {
    if (edge < .11) {
      const glaze = Math.max(0, 1 - Math.abs(edge - .055) * 55)
      return { color: shade(color, 30 * glaze - 8), height: .6 + .23 * glaze, roughness: .42 }
    }
    const wave = Math.sin(Math.PI * (u * 4 + v * 3) + .8 * Math.sin(v * Math.PI * 4))
    const glint = Math.max(0, wave) ** 9
    const meniscus = Math.max(0, 1 - (edge - .11) * 29)
    return { color: tint([45, 114, 132], [177, 225, 219], .39 * glint + .45 * meniscus),
      height: .38 + .02 * wave + .07 * meniscus, roughness: .17 }
  },
  riftChisel: ({ u, v, edge, color, id }) => {
    const left = Math.abs(u - .5)
    const trace = Math.min(Math.abs(v - .22 - left * .79), Math.abs(v - .50 - left * .66))
    const motif = trace < .038 || Math.abs(edge - .064) < .021
    const grit = (noise(u, v, 18, id) - .5) * 25
    return { color: shade(color, grit + (motif ? 26 : -21)), height: motif ? .79 : .46, roughness: .82 }
  },
  sulfurVeins: ({ u, v, id, color }) => {
    const ripple = noise(u, v, 8, id)
    const crack = Math.abs(Math.sin((v * 2 + u * .7 + ripple * .59) * Math.PI * 2))
    const glow = Math.max(0, 1 - crack * 2.9)
    return { color: tint(shade(color, ripple * 38 - 41), [203, 245, 78], glow * .94),
      height: .52 + ripple * .16 - glow * .15, roughness: .37, emission: glow * .94 }
  },
  fossilFrond: ({ u, v, color, id }) => {
    const x = Math.abs(u - .50 + (v - .5) * .28)
    const width = Math.max(0, .29 - Math.abs(v - .54) * .64)
    const leaf = Math.abs(Math.sin((v + x * .51) * Math.PI * 12)) < .31 && x < width
    const stem = x < .027 && v > .12 && v < .87
    const grit = (noise(u, v, 17, id) - .5) * 21
    return { color: leaf || stem ? tint(shade(color, grit), [219, 187, 132], .81) : shade(color, grit - 24),
      height: leaf || stem ? .64 : .48, roughness: .9 }
  },
  fjordKnot: ({ u, v, edge, color, id }) => {
    const rise = Math.sin(u * Math.PI * 4) * .21
    const upper = Math.abs(v - .5 - rise), lower = Math.abs(v - .5 + rise)
    const ribbon = Math.min(upper, lower)
    const seam = Math.abs(edge - .062) < .021
    const raised = ribbon < .061 || seam
    const grain = (noise(u, v, 18, id) - .5) * 18
    const tone = raised ? (upper > lower ? 36 : 17) : -23
    return { color: shade(color, tone + grain), height: raised ? .76 : .41, roughness: .79 }
  },
  sunCourse: ({ u, v, color, id }) => {
    const row = Math.floor(v * 4), offset = fraction(u * 2 + row * .5)
    const seam = Math.min(offset, 1 - offset, fraction(v * 4))
    const groove = Math.abs(Math.sin((u + v * .49) * 44))
    const sand = (noise(u, v, 19, id) - .5) * 26
    return { color: shade(color, seam < .063 ? -44 : sand + groove * 13), height: seam < .063 ? .22 : .6, roughness: .83 }
  },
  tideInlay: ({ u, v, edge, color }) => {
    const row = Math.sin(v * Math.PI * 8 + Math.sin(u * Math.PI * 4) * 1.2)
    const bead = Math.sin(u * Math.PI * 18) * row
    const joint = edge < .035 || Math.abs(row) < .085
    return { color: joint ? shade(color, -42) : tint(color, [194, 224, 185], Math.max(0, bead) ** 3 * .85),
      height: joint ? .24 : .68, roughness: .42 }
  },
  stormRivets: ({ u, v, edge, color, id }) => {
    const bolt = Math.hypot(Math.abs(u - .5) - .36, Math.abs(v - .5) - .36) < .042
    const angle = Math.abs(fraction(u * 2 - v * 2) - .5)
    const patina = noise(u, v, 11, id)
    const stripe = angle < .09 && edge > .16
    return { color: shade(tint(color, [51, 133, 117], patina * .42), bolt ? 55 : stripe ? 28 : edge < .07 ? -37 : -4),
      height: bolt ? .92 : stripe ? .75 : .55, roughness: .44 }
  },
  rimeveins: ({ u, v, color, id }) => {
    const flow = Math.abs(Math.sin((u * 3 + v * .4 + noise(u, v, 7, id) * .26) * Math.PI * 2))
    const band = v < .1 || v > .91
    return { color: tint(shade(color, band ? -16 : flow * 21), [207, 234, 238], Math.max(0, flow - .9) * 8),
      height: band ? .77 : .45 + flow * .23, roughness: .53 }
  },
  weatherDial: ({ u, v, color, id }) => {
    const x = u - .5, y = v - .5, radius = Math.hypot(x, y)
    const ticks = radius > .24 && Math.cos(Math.atan2(y, x) * 12) > .83
    const needle = x > -.04 && x < .22 && Math.abs(y - x * .56) < .024
    const bronze = radius > .36
    const ink = ticks || needle || radius < .026
    const grain = (noise(u, v, 11, id) - .5) * 20
    return { color: shade(bronze ? [148, 102, 66] : ink ? [35, 66, 88] : tint(color, [227, 245, 230], .66), grain),
      height: bronze ? .76 : ink ? .45 : .56, roughness: bronze ? .57 : .32,
      emission: bronze || ink ? 0 : .19 }
  },
  mosaicDust: ({ u, v, color, id }) => {
    const grit = noise(u, v, 28, id) * 54 - 26
    const powder = noise(u, v, 6, id) > .48
    const tesserae = Math.min(fraction(u * 6), fraction(v * 6)) < .083
    return { color: shade(color, grit + (powder ? 12 : tesserae ? -35 : -11)),
      height: powder ? .62 : tesserae ? .28 : .54, roughness: .95 }
  },
  rootBraid: ({ u, v, color, id }) => {
    const bulge = noise(u, v, 6, id)
    const x = Math.cos((u + v * .52 + bulge * .08) * 36)
    const z = Math.cos((v - u * .52 - bulge * .08) * 36)
    const braid = Math.max(x, z) - Math.max(0, Math.min(x, z)) * .23
    return { color: shade(color, braid * 62 - 15), height: .36 + braid * .33, roughness: .91 }
  },
  lens: ({ u, v, color }) => {
    const distance = Math.hypot(u - .5, v - .5)
    const ring = Math.cos(distance * 44)
    const glass = distance < .43
    return { color: glass ? tint(color, [255, 228, 156], .55 + ring * .24) : shade(color, -48),
      height: .53 + ring * .13, roughness: .36, emission: glass ? .56 + ring * .27 : 0 }
  },
} satisfies Record<string, DecorationFinish>
