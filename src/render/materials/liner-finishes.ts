import { field, fraction, noise, shade, smooth, tint } from 'slop3.js/materials/patterns'
import type { RGB, Sample } from 'slop3.js/materials/patterns'
import type { DecorationFace, DecorationFinish } from './expedition-finishes'

const brass: RGB = [201, 160, 74]
const iron: RGB = [52, 54, 58]
const seam = (x: number) => Math.min(fraction(x), 1 - fraction(x))

/** Distance to the nearest rivet head of a row with `count` rivets that runs along `along` at offset `across`. */
function rivetRow(along: number, across: number, count: number) {
  return Math.hypot(seam(along * count + .5) / count, across)
}

/** Lapped shell plating: one strake per block with a riveted landing below and a single butt strap. */
function plating({ u, v, id, color }: DecorationFace): Sample {
  const landing = v > .93
  const butt = u < .022
  const rivet = Math.min(rivetRow(u, v - .86, 8), rivetRow(u, v - .07, 8), rivetRow(v, u - .075, 6)) < .017
  const streak = (field(u, v, 5, 2, id) - .5) * 9 + (noise(u, v, 23, id + 5) - .5) * 7
  const tone = landing || butt ? -17 : rivet ? 13 : streak + smooth(.7, .93, v) * 5
  return { color: shade(color, tone), height: landing || butt ? .38 : rivet ? .74 : .58, roughness: rivet ? .46 : .63 }
}

/** Caulked planks with seams that run along `across === false ? v : u`. */
function planking({ u, v, id, color }: DecorationFace, across: boolean): Sample {
  const along = across ? u : v
  const side = across ? v : u
  const plank = Math.floor(side * 5)
  const pitch = seam(side * 5) < .05
  const butt = Math.abs(along - fraction(plank * .37 + .2)) < .008
  const grain = across ? field(u, v, 3, 61, id) : field(u, v, 61, 3, id)
  const wear = (field(u, v, 4, 4, id + plank) - .5) * 12
  return { color: pitch || butt ? [38, 31, 26] : shade(color, (grain - .5) * 21 + wear + (plank % 2) * 4),
    height: pitch || butt ? .36 : .6, roughness: pitch ? .7 : .84 }
}

/** A Scotch-boiler furnace front: a round fire door above the ash pit, drawn open while the fire burns. */
function furnaceFront({ u, v, id }: DecorationFace, lit: boolean): Sample {
  const radius = Math.hypot(u - .5, (v - .43) * 1.08)
  const ring = Math.abs(radius - .31) < .034
  const mouth = radius < .31
  const ashPit = v > .82 && v < .93 && Math.abs(u - .5) < .3
  const rivet = Math.min(rivetRow(u, v - .05, 7), rivetRow(v, u - .05, 7), rivetRow(v, u - .95, 7)) < .018
  const plate = shade(iron, (noise(u, v, 19, id) - .5) * 15 + (rivet ? 14 : 0))
  if (ring) return { color: shade(iron, 27), height: .82, roughness: .5 }
  if (ashPit) {
    const ash = lit ? smooth(.2, .9, noise(u, v, 31, id + 9)) : 0
    return { color: tint([17, 15, 15], [214, 92, 36], ash * .8), height: .24, roughness: .9, emission: ash * .46 }
  }
  if (!mouth) return { color: plate, height: rivet ? .72 : .56, roughness: .68 }
  if (lit) {
    const flame = smooth(.31, 0, radius) * .55 + noise(u, v, 13, id + 3) * .5
    const coal = noise(u, v, 17, id + 21) < .3 + (v - .43) * .9
    return { color: coal ? tint([62, 22, 12], [235, 96, 31], flame) : tint([231, 104, 32], [255, 226, 143], flame),
      height: .22 + flame * .1, roughness: .74, emission: coal ? .36 + flame * .3 : .7 + flame * .3 }
  }
  const hinge = u < .29 && (Math.abs(v - .31) < .028 || Math.abs(v - .55) < .028)
  const latch = Math.abs(u - .72) < .025 && Math.abs(v - .43) < .1
  const peep = Math.hypot(u - .5, v - .43) < .045
  const draught = Math.abs(v - .6) < .014 && Math.abs(u - .5) < .15
  return { color: peep || draught ? [14, 13, 14] : shade(iron, hinge || latch ? 30 : -9 + smooth(.31, .1, radius) * 9),
    height: hinge || latch ? .78 : peep || draught ? .3 : .64, roughness: .58 }
}

const whitePaint: RGB = [226, 224, 214]

export const linerFinishes = {
  deckhead: ({ u, v, id }) => {
    const beam = seam(u * 2) < .06
    const rivet = rivetRow(v, seam(u * 2) - .11, 6) < .016
    const stain = (noise(u, v, 9, id) - .5) * 9
    return { color: shade(whitePaint, beam ? -22 : rivet ? 9 : stain), height: beam ? .74 : rivet ? .7 : .55, roughness: .6 }
  },
  hullRivets: plating,
  sheerLine: face => {
    const band = Math.abs(face.v - .5) < .11
    const plate = plating(face)
    if (!band) return plate
    const worn = (noise(face.u, face.v, 27, face.id) - .5) * 20
    return { color: shade([214, 172, 66], worn), height: plate.height + .04, roughness: .44 }
  },
  deckSeams: face => planking(face, false),
  deckSeamsAcross: face => planking(face, true),
  linoleum: ({ u, v, id, color }) => {
    const x = u * 4
    const y = v * 4
    const diamond = Math.abs(fraction(x) - .5) + Math.abs(fraction(y) - .5)
    const dark = (Math.floor(x) + Math.floor(y)) % 2 === 0
    const inlay = diamond < .2
    const joint = Math.min(seam(x), seam(y)) < .018
    const mottle = (noise(u, v, 41, id) - .5) * 11
    const red: RGB = [132, 58, 46]
    const tone = dark === inlay ? color : red
    return { color: joint ? shade(color, -34) : shade(tone, mottle), height: joint ? .47 : .55, roughness: .42 }
  },
  honourClock: ({ u, v, id, color, edge }) => {
    const radius = Math.hypot(u - .5, v - .46)
    const angle = Math.atan2(v - .46, u - .5)
    const grain = (field(u, v, 4, 47, id) - .5) * 18
    if (radius < .17) {
      const tick = radius > .125 && Math.cos(angle * 12) > .93
      const hour = radius < .09 && Math.abs(angle + Math.PI * .5 + .52) < .11
      const minute = radius < .135 && Math.abs(angle - Math.PI * .5 - .35) < .055
      return { color: tick || hour || minute || radius < .016 ? [44, 36, 30] : [235, 226, 201], height: .58, roughness: .3 }
    }
    if (radius < .205) return { color: shade(brass, Math.cos(angle * 24) * 9), height: .8, roughness: .34 }
    const figure = (side: number) => {
      const x = (u - .5) * side - .31
      const head = Math.hypot(x, v - .33) < .05
      const robe = Math.abs(x) < .045 + (v - .38) * .16 && v > .37 && v < .84
      const wing = Math.abs(x + .075) < .03 + (v - .3) * .07 && v > .28 && v < .62
      return head || robe || wing
    }
    const laurel = Math.abs(radius - .25) < .022 && Math.cos(angle * 18) > -.2 && v > .34
    const plinth = v > .86 && edge > .05
    const raised = figure(1) || figure(-1) || laurel || plinth || edge < .05
    return { color: shade(color, grain + (raised ? 24 : -12)), height: raised ? .78 : .42, roughness: .7 }
  },
  steamerTrunk: ({ u, v, id, color, edge }) => {
    const slat = seam(u * 3 + .5) < .12
    const corner = Math.max(Math.abs(u - .5), Math.abs(v - .5)) > .41 && edge < .09
    const lock = Math.abs(u - .5) < .065 && Math.abs(v - .2) < .075
    const strap = Math.abs(v - .2) < .028 || Math.abs(v - .72) < .028
    const weave = Math.sin(u * 150 * Math.PI) * Math.sin(v * 150 * Math.PI) * 5
    const label = Math.abs(u - .29) < .1 && Math.abs(v - .47) < .075
    if (corner || lock) return { color: shade(brass, (noise(u, v, 20, id) - .5) * 20), height: .82, roughness: .36 }
    if (slat) return { color: shade([122, 84, 48], (field(u, v, 3, 44, id) - .5) * 24), height: .74, roughness: .78 }
    if (label) return { color: shade([226, 214, 183], Math.abs(v - .47) < .012 ? -90 : weave), height: .57, roughness: .8 }
    return { color: shade(strap ? [61, 41, 27] : color, weave), height: strap ? .66 : .54, roughness: .9 }
  },
  furnaceDoors: face => furnaceFront(face, false),
  furnaceFire: face => furnaceFront(face, true),
  cutGlass: ({ u, v, color, edge }) => {
    const facet = Math.abs(Math.sin((u + v) * Math.PI * 7)) * Math.abs(Math.sin((u - v) * Math.PI * 7))
    const mount = edge < .06
    return { color: mount ? shade(brass, -12) : tint(color, [255, 248, 222], facet), height: mount ? .78 : .46 + facet * .16,
      roughness: mount ? .4 : .2, emission: mount ? 0 : .58 + facet * .4 }
  },
  chain: ({ u, v, id, color }) => {
    const link = (centre: number, wide: boolean) => {
      const y = seam(v * 2 + centre) / 2
      const x = Math.abs(u - .5)
      const outer = Math.hypot(x / (wide ? .2 : .07), y / .19)
      const inner = wide ? Math.hypot(x / .1, y / .11) : 2
      return outer < 1 && inner > 1
    }
    const face = link(.5, true)
    const edge = link(0, false)
    const rust = (noise(u, v, 24, id) - .5) * 26
    return { color: shade(color, rust + (face ? 10 : -8)), height: face ? .7 : .55, roughness: .66, alpha: Number(face || edge) }
  },
} satisfies Record<string, DecorationFinish>
