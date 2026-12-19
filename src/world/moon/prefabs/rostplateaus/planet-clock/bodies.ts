import { Block as B } from '../../../../block-ids'
import type { Vec3 } from '../../../../grid'
import { noise } from '../../../../noise'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { eachColumn, sculpt } from '../../drawing/sculpt'
import { limb } from '../limbs'
import { FLOOR, SUN } from './plan'

type Surface = (x: number, y: number, z: number) => number

/** A sphere whose surface is asked relative to its middle. */
export function globe(p: PrefabBuilder, [cx, cy, cz]: Vec3, radius: number, surface: Surface) {
  const reach = Math.ceil(radius)
  sculpt(p, [cx - reach, cy - reach, cz - reach], [cx + reach, cy + reach, cz + reach], (x, y, z) =>
    Math.hypot(x - cx, y - cy, z - cz) <= radius + .2 ? surface(x - cx, y - cy, z - cz) : undefined)
}

/** The same surface as a round medallion in the floor, straight below the planet. */
export function medallion(p: PrefabBuilder, [cx, , cz]: Vec3, surface: Surface) {
  sculpt(p, [cx - 1, FLOOR, cz - 1], [cx + 1, FLOOR, cz + 1], (x, _y, z) =>
    x === cx && z === cz ? B.Glow : surface(x - cx, 0, z - cz))
}

/** Directions from the middle of the Earth towards its continents, and how far each one spreads. */
const continents = [[.9, 0, .3, .48], [.55, .6, .45, .5], [-.55, .55, .5, .42], [-.5, -.3, .75, .4], [.15, -.45, -.85, .42], [-.8, .3, -.5, .45]] as const

/** Oceans, continents, a few drifting clouds and white caps of the home planet. */
export const homeland = (radius: number, seed: number): Surface => (x, y, z) => {
  if (Math.abs(y) > radius * .78) return B.Snow
  if (noise((x + y * 2) / 2.2, (z - y) / 2.2, seed) > .76) return B.WhiteStrake
  const land = continents.some(([cx, cy, cz, spread]) => Math.hypot(x / radius - cx, y / radius - cy, z / radius - cz) < spread)
  return land ? B.GreenCeramic : B.BlueCeramic
}

/** A burnt rock with glowing cracks. */
export const cinders: Surface = (x, y, z) => (x * 2 + y * 3 + z) % 4 ? B.Cinder : B.Emberstone

/** Cloud belts of a gas planet from two stones. */
export const belts = (light: number, dark: number): Surface => (_x, y) => y % 2 ? dark : light

/** A glowing ball on the tip of the spindle with rays all around and one upwards. */
export function sun(p: PrefabBuilder) {
  globe(p, [0, SUN, 0], 4, () => B.Glow)
  limb(p, t => [0, SUN + 4 + t * 3, 0], t => 1 - .7 * t, () => B.GoldFiligree)
  for (let turn = 0; turn < 8; turn++) {
    const bearing = turn * Math.PI / 4, length = turn % 2 ? 2 : 3.5
    limb(p, t => [Math.sin(bearing) * (4.4 + t * length), SUN, Math.cos(bearing) * (4.4 + t * length)],
      t => .9 - .6 * t, () => B.GoldFiligree)
  }
}

/** A tilted ring around a body; where it climbs a block it is two blocks thick, so its steps share a face. */
function halo(p: PrefabBuilder, [cx, cy, cz]: Vec3, inner: number, outer: number, tilt: number, block: number) {
  const reach = Math.ceil(outer), rise = (x: number) => cy + Math.round((x - cx) * tilt)
  eachColumn(reach, (dx, dz) => {
    const r = Math.hypot(dx, dz), x = cx + dx
    if (r >= inner && r <= outer) p.box(x, rise(x), cz + dz, x, rise(x + 1), cz + dz, block)
  })
}

/** The wide ring of a planet, carried by two short struts on the line where it does not tilt. */
export function rings(p: PrefabBuilder, middle: Vec3, radius: number, block: number) {
  const [x, y, z] = middle
  halo(p, middle, radius + 1.4, radius + 3.6, .3, block)
  for (const side of [-1, 1]) p.box(x, y, z + side * Math.floor(radius), x, y, z + side * Math.ceil(radius + 1.4), block)
}

const moonStones = [B.PaleScree, B.Ice, B.Emberstone, B.Amethyst, B.RedSand]
const MOON_TRACK = 9
/** The track runs below the Earth, so neither it nor the moons hide the planet. */
const MOON_DROP = 6

/** The five moons of the Stillen sit like beads on a common track, which hangs from the southern ice cap. */
export function moons(p: PrefabBuilder, [cx, cy, cz]: Vec3, phase: number, track: number) {
  const y = cy - MOON_DROP
  halo(p, [cx, y, cz], MOON_TRACK - .71, MOON_TRACK + .71, 0, track)
  p.box(cx, y, cz, cx, cy - 4, cz, track)
  p.box(cx, y, cz - MOON_TRACK, cx, y, cz + MOON_TRACK, track)
  for (const [i, stone] of moonStones.entries()) {
    const bearing = phase + i * Math.PI * .4
    const x = cx + Math.round(Math.sin(bearing) * MOON_TRACK), z = cz + Math.round(Math.cos(bearing) * MOON_TRACK)
    globe(p, [x, y, z], 1.3, () => stone)
  }
}
