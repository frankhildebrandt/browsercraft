import { field, fraction, noise, shade, smooth } from 'slop3.js/materials/patterns'
import type { RGB, Sample } from 'slop3.js/materials/patterns'
import { tntInk } from './tnt-lettering'

const STAINED_WOOD: RGB = [92, 62, 42]
const IRON: RGB = [64, 62, 60]
const STENCIL: RGB = [205, 86, 38]
const BRASS: RGB = [189, 145, 78]
const HEMP: RGB = [112, 88, 58]
const PLANKS = 5
const STRAPS = [.15, .85] as const
const STRAP_HALF = .045
const DIAMOND_CENTER = .37
const DIAMOND_RADIUS = .1
const TEXT_TOP = .52
const TEXT_BOTTOM = .66
const SOCKET_RADIUS = .065
const FUSE_START = .085
const FUSE_PITCH = .052
const FUSE_TURNS = 3.6
const FUSE_HALF = .019

/** Dark-stained boards running along `along`, numbered across `across`, with grain, seams and a darker rim. */
function boards(along: number, across: number): Sample {
  const plank = Math.floor(across * PLANKS)
  const seam = Math.abs(fraction(across * PLANKS) - .5) > .46
  const grain = (field(along + plank * .37, across, 6, 70, 5520) - .5) * 30 + (noise(along, across, 90, 5521) - .5) * 10
  const color = shade(STAINED_WOOD, grain + (plank % 2 ? -6 : 4))
  return { color: seam ? shade(color, -34) : color, height: seam ? .26 : .55, roughness: .8 }
}

/** Whether the stencil paint at (`u`, `v`) has worn off: blotchy wear that is heavier at the edges of the board. */
const worn = (u: number, v: number) => noise(u, v, 21, 5522) * .7 + noise(u, v, 57, 5523) * .3 < .34

/** The warning diamond above the lettering: a painted outline around a small flame. */
function warningMark(u: number, v: number) {
  const dx = Math.abs(u - .5), dy = v - DIAMOND_CENTER
  const outline = Math.abs(dx + Math.abs(dy) - DIAMOND_RADIUS) < .012
  const flame = Math.hypot(dx * 1.3, dy - .02) < .032 + Math.max(0, -dy) * .55 && dy > -.06 && dy < .05
  return outline || flame
}

/** A riveted iron strap across the crate. */
function strap(u: number, v: number, center: number): Sample {
  const rivet = [.1, .5, .9].some(x => Math.hypot(u - x, v - center) < .021)
  const rust = (noise(u, v, 33, 5524) - .5) * 18
  return { color: rivet ? shade(IRON, 38) : shade(IRON, rust + (v < center ? 8 : -6)),
    height: rivet ? .92 : .76, roughness: rivet ? .4 : .55 }
}

/** One side of the blasting crate: vertical planks, two iron straps, nail heads and a stencilled warning. */
export function tntSide(u: number, v: number): Sample {
  const band = STRAPS.find(center => Math.abs(v - center) < STRAP_HALF)
  if (band !== undefined) return strap(u, v, band)
  const nail = STRAPS.some(center => Math.abs(Math.abs(v - center) - .085) < .012) &&
    Math.abs(fraction(u * PLANKS) - .5) < .025
  if (nail) return { color: shade(IRON, 20), height: .8, roughness: .45 }
  const wood = boards(v, u)
  const painted = (warningMark(u, v) || tntInk(u, v, TEXT_TOP, TEXT_BOTTOM)) && !worn(u, v)
  return painted ? { ...wood, color: shade(STENCIL, (noise(u, v, 40, 5525) - .5) * 24), roughness: .7 } : wood
}

/** Distance from (`u`, `v`) to the fuse coiled around the centre of the lid, and the angle along it there. */
function fuseCoil(u: number, v: number) {
  const radius = Math.hypot(u - .5, v - .5)
  const angle = Math.atan2(v - .5, u - .5) + Math.PI
  let nearest = Infinity, along = 0
  for (let turn = 0; turn < Math.ceil(FUSE_TURNS); turn++) {
    const turned = angle + turn * Math.PI * 2
    if (turned > FUSE_TURNS * Math.PI * 2) break
    const gap = Math.abs(radius - FUSE_START - FUSE_PITCH * turned / (Math.PI * 2))
    if (gap < nearest) [nearest, along] = [gap, turned]
  }
  return { gap: nearest, along }
}

/** The crate's lid or bottom: planks; the lid carries a coiled, twisted fuse leading into a brass socket. */
export function tntCap(u: number, v: number, fuse: boolean): Sample {
  const rim = Math.min(u, v, 1 - u, 1 - v) < .05
  const wood = boards(u, v)
  if (!fuse) return rim ? { ...wood, color: shade(wood.color, -18) } : wood
  const radius = Math.hypot(u - .5, v - .5)
  if (radius < SOCKET_RADIUS) {
    const hole = radius < .028
    return { color: hole ? [30, 24, 20] : shade(BRASS, (1 - radius / SOCKET_RADIUS) * 30 - 10),
      height: hole ? .5 : .9, roughness: hole ? .9 : .3 }
  }
  const { gap, along } = fuseCoil(u, v)
  if (gap < FUSE_HALF) {
    const twist = Math.sin(along * 26 - gap * 120) * .5 + .5
    return { color: shade(HEMP, twist * 34 - 14 - smooth(0, FUSE_HALF, gap) * 26), height: .95 - gap * 6, roughness: .9 }
  }
  return rim ? { ...wood, color: shade(wood.color, -18) } : wood
}
