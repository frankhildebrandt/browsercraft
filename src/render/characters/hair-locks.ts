import { loft } from 'slop3.js/geometry/loft'
import { sweep, type Station } from 'slop3.js/geometry/sweep'
import type { Vec3 } from '../../world/grid'
import type { HeadShape } from './folk-shapes'
import { shade } from './pixel-mesh'

/** Ellipsoid that approximates the skull, so locks can be laid over any folk's head. */
interface Skull { center: Vec3; radius: Vec3 }

function skullOf({ width, height, depth }: HeadShape, crown: number): Skull {
  return { center: [0, height * .53, -depth * .012], radius: [width * .5 * crown, height * .5, depth * .54] }
}

/** A point on the skull at azimuth `theta` (0 faces forward, positive toward +x) and polar angle `phi`. */
function onSkull({ center, radius }: Skull, theta: number, phi: number, lift: number): { point: Vec3; out: Vec3 } {
  const out: Vec3 = [Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta)]
  const point = center.map((c, axis) => c + out[axis] * (radius[axis] + lift)) as Vec3
  return { point, out }
}

// Height of the hairline relative to the head, from the forehead (0) over the ears to the nape (1).
const hairline = (turn: number) => .78 - .30 * turn - .16 * turn * turn

interface LockShape {
  /** Extra length that hangs straight down below the hairline, in head heights. */
  hang?: number
  /** Forward sweep of the tip, as a fraction of the lock length. */
  curl?: number
  width: number
  volume: number
  /** Polar angle where the lock starts; small values start at the crown. */
  root?: number
  swatch: number
}

/** One tapering, clumped lock from the crown down to the hairline and optionally further down. */
function lock(head: HeadShape, skull: Skull, theta: number, shape: LockShape): Station[] {
  const { height } = head
  const turn = (1 - Math.cos(theta)) / 2
  const endY = hairline(turn) * height
  const phiEnd = Math.acos(Math.min(1, Math.max(-1, (endY - skull.center[1]) / skull.radius[1])))
  const phiStart = shape.root ?? .12
  const stations: Station[] = []
  const steps = 7
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const phi = phiStart + (phiEnd - phiStart) * t
    const lift = .006 + shape.volume * Math.sin(Math.PI * Math.min(1, t * 1.25)) * (shape.hang ? 1 : 1 - t * .5)
    const { point, out } = onSkull(skull, theta, phi, lift)
    const taper = shape.hang ? 1 - t * .15 : 1 - t * t * .3
    stations.push({ center: point, facing: out, width: shape.width * taper, thickness: shape.width * .38 * taper + .002,
      swatch: i === 0 ? 0 : shape.swatch })
  }
  const last = stations[stations.length - 1]
  if (shape.hang) {
    // Long hair falls straight down from the hairline, widening slightly before it tapers to the tips.
    const [x, y, z] = last.center
    const drop = shape.hang * height
    for (let i = 1; i <= 4; i++) {
      const t = i / 4
      const spread = 1 + t * .08
      stations.push({ center: [x * spread, y - drop * t, z * spread - t * .01], facing: last.facing,
        width: shape.width * (1 - t * t * .85), thickness: shape.width * .36 * (1 - t * .6) + .002, swatch: 2 })
    }
  } else {
    // The tip falls past the hairline, lifts off the skin a little and ends in a point.
    const { center: [x, y, z], facing: [fx, , fz] } = last
    const fall = (shape.curl ?? .03) * height
    for (const [t, size] of [[.55, .6], [1, 0]] as const) {
      stations.push({ center: [x + fx * fall * .25 * t, y - fall * t, z + fz * fall * .25 * t],
        facing: last.facing, width: shape.width * .7 * size, thickness: shape.width * .26 * size + .001, swatch: 2 })
    }
  }
  return stations
}

/**
 * Hand-sculpted looking hair: overlapping clumps of locks over a hair-colored scalp.
 * `style` follows the editor: short (1), parted (2), ponytail (4), shoulder length (5) and bun (6).
 * Under headwear only the locks below the rim remain.
 */
export function fitHairLocks(head: HeadShape, style: number, crown: number, covered = false) {
  const { mesh, width, height, depth, hair } = head
  const skull = skullOf(head, crown)
  const palette = [shade(hair, .62), hair, shade(hair, 1.2), shade(hair, .86)]
  const count = 14
  const long = style === 5
  const pulledBack = style === 4 || style === 6
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i < count; i++) {
      const theta = (i + layer * .5) / count * Math.PI * 2 + (style === 2 ? .35 : 0)
      const front = Math.cos(theta)
      if (covered && layer === 0) continue
      const shape: LockShape = {
        width: width * (layer ? .14 : .17),
        volume: (layer ? .03 : .045) * (pulledBack ? .45 : 1),
        root: layer ? .32 : .08,
        swatch: 1 + (i + layer) % 3,
        // Front locks fall onto the forehead as chunky bangs; the rest flicks out at the tips.
        curl: pulledBack ? .02 : front > .4 ? .22 : .12,
        hang: long && front < .55 ? .55 + (1 - front) * .1 : undefined,
      }
      mesh.sculpt(sweep(lock(head, skull, theta, shape), 7), [0, 0, 0], [1, 1, 1], palette, 'hair', true)
    }
  }
  if (style === 4) {
    const back = -depth * .6
    const tail: Station[] = [[.80, 0, .07], [.72, -.06, .085], [.5, -.12, .09], [.28, -.13, .075], [.1, -.1, .05], [-.04, -.07, 0]]
      .map(([y, z, w], index) => ({ center: [0, y * height, back + z * depth] as Vec3, facing: [0, 0, -1] as Vec3,
        width: w * width * 1.4, thickness: w * width, swatch: index ? 1 + index % 2 : 0 }))
    mesh.sculpt(sweep(tail, 10), [0, 0, 0], [1, 1, 1], palette, 'hair', true)
    mesh.sculpt(loft([{ y: -.02, radius: [width * .085, width * .075] }, { y: .02, radius: [width * .085, width * .075] }], 10),
      [0, height * .75, back - depth * .06], [1, 1, 1], [shade(head.paint, .9)], 'cloth', true)
  }
  if (style === 6) {
    const r = width * .17
    mesh.sculpt(loft([
      { y: -r, radius: [0, 0] }, { y: -r * .7, radius: [r * .7, r * .7], swatch: 1 }, { y: 0, radius: [r, r], swatch: 2 },
      { y: r * .7, radius: [r * .7, r * .7], swatch: 1 }, { y: r, radius: [0, 0] },
    ], 12), [0, height * .9, -depth * .56], [1, 1, 1], palette, 'hair', true)
  }
}
