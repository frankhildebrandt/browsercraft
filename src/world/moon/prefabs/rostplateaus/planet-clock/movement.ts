import { Block as B } from '../../../../block-ids'
import type { Vec3 } from '../../../../grid'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { sculpt } from '../../drawing/sculpt'
import { limb } from '../limbs'
import { CELLAR, FLOOR, SUN, orbits, planets, seat, type Orbit, type Planet, type Works } from './plan'

/** Teeth stand out against the rim and the four spokes of a wheel. */
interface Cog { readonly rim: number; readonly tooth: number }

/**
 * The block at a point of a wheel's plane: four spokes and a rim with a ring of teeth around them. The diagonals
 * stay free of teeth, which would square off a small wheel.
 */
function cog({ rim, tooth }: Cog, radius: number, u: number, v: number) {
  const r = Math.hypot(u, v)
  if (r > radius + .4) {
    const beat = Math.cos(Math.atan2(v, u) * radius * 4)
    return r < radius + 1.3 && beat > .2 && Math.abs(u) !== Math.abs(v) ? tooth : undefined
  }
  return r > radius - .55 || !u || !v ? rim : undefined
}

/** A cogwheel lying flat around an upright axle. */
export function cogwheel(p: PrefabBuilder, [cx, y, cz]: Vec3, radius: number, metals: Cog) {
  const reach = radius + 1
  sculpt(p, [cx - reach, y, cz - reach], [cx + reach, y, cz + reach], (x, _y, z) =>
    cog(metals, radius, x - cx, z - cz))
}

/** A cogwheel standing upright, seen from the front. */
export function uprightWheel(p: PrefabBuilder, [cx, cy, z]: Vec3, radius: number, metals: Cog) {
  const reach = radius + 1
  sculpt(p, [cx - reach, cy - reach, z], [cx + reach, cy + reach, z], (x, y) =>
    cog(metals, radius, x - cx, y - cy))
}

/** The spindle rises from the cellar floor through a stout base up to the sun and turns a small wheel below two arms. */
export function spindle(p: PrefabBuilder, { wheel, arm }: Works) {
  sculpt(p, [-2, CELLAR + 1, -2], [2, SUN - 4, 2], (x, y, z) => {
    const inBase = y > FLOOR && y < FLOOR + 3
    if (Math.hypot(x, z) < (inBase ? 2.3 : 1.1)) return y % 4 ? arm : B.EngineCasting
  })
  for (const { height } of [orbits.earth, orbits.ringed]) cogwheel(p, [0, height - 1, 0], 2, { rim: wheel, tooth: arm })
}

/** An arm carries its planet on one side and a small counterweight on the other. */
function arm(p: PrefabBuilder, orbit: Orbit, bearing: number, { arm: metal, ring }: Works) {
  const [x, y, z] = seat(orbit, bearing)
  const back = -3.5 / orbit.reach
  limb(p, t => [x * (back + (1 - back) * t), y, z * (back + (1 - back) * t)], () => .7, () => metal)
  limb(p, () => [x * back, y, z * back], () => 1, () => ring)
}

export function arms(p: PrefabBuilder, bearings: Record<Planet, number>, works: Works) {
  for (const planet of planets) arm(p, orbits[planet], bearings[planet], works)
}
