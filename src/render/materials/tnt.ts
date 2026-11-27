import { fraction, noise, shade, smooth, tint } from './pattern'
import type { RGB, Sample } from './pattern'
import { tntInk } from './tnt-lettering'

const PAPER_RED: RGB = [178, 44, 34]
const BAND: RGB = [231, 216, 182]
const INK: RGB = [38, 29, 27]
const STICK_END: RGB = [214, 190, 146]
const FUSE: RGB = [58, 52, 47]
const STICKS = 4
const BAND_TOP = .36
const BAND_BOTTOM = .64

/** The rounded red paper of one of the bundled sticks, darker towards the seams between sticks. */
function stickPaper(u: number, v: number): RGB {
  const across = fraction(u * STICKS)
  const curve = Math.cos((across - .5) * Math.PI)
  const grain = (noise(u, v, 23, 4410) - .5) * 14 + (noise(u, v * .25, 61, 4411) - .5) * 8
  return shade(PAPER_RED, (curve - .72) * 70 + grain)
}

/** The pale band wrapped around the bundle, with thin printed rules and the "TNT" lettering. */
function band(u: number, v: number): Sample {
  const rule = Math.min(Math.abs(v - BAND_TOP - .028), Math.abs(v - BAND_BOTTOM + .028)) < .009
  const inked = rule || tntInk(u, v, BAND_TOP + .075, BAND_BOTTOM - .075)
  const paper = shade(BAND, (noise(u, v, 31, 4412) - .5) * 16)
  return { color: inked ? INK : paper, height: inked ? .58 : .64, roughness: inked ? .7 : .86 }
}

/** One side of the charge: four red paper sticks held together by a printed band. */
export function tntSide(u: number, v: number): Sample {
  const edge = Math.min(v, 1 - v)
  if (v > BAND_TOP && v < BAND_BOTTOM) return band(u, v)
  const seam = Math.abs(fraction(u * STICKS) - .5) > .47
  const paper = stickPaper(u, v)
  return { color: seam ? shade(paper, -38) : shade(paper, edge < .035 ? -26 : 0),
    height: seam ? .3 : .5 + smooth(0, .06, edge) * .08, roughness: .82 }
}

/** The bundled stick ends seen from above or below; the top carries the twisted fuse in the middle. */
export function tntCap(u: number, v: number, fuse: boolean): Sample {
  const fuseRadius = Math.hypot(u - .5, v - .5)
  if (fuse && fuseRadius < .075) {
    const twist = Math.sin(Math.atan2(v - .5, u - .5) * 3 + fuseRadius * 90) * .5 + .5
    return { color: shade(FUSE, twist * 30 - 6), height: .95, roughness: .9 }
  }
  const cx = fraction(u * STICKS) - .5, cy = fraction(v * STICKS) - .5
  const radius = Math.hypot(cx, cy) * 2
  if (radius > .9) return { color: shade(PAPER_RED, -70), height: .18, roughness: .9 }
  const rim = radius > .7
  const grain = (noise(u, v, 37, 4413) - .5) * 18
  const end = tint(STICK_END, shade(STICK_END, -50), smooth(.25, .7, radius))
  return { color: rim ? shade(PAPER_RED, grain - 10) : shade(end, grain), height: rim ? .55 : .48 - radius * .12,
    roughness: .86 }
}
