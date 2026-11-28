import type { Vec3 } from '../../world/grid'

export const MAX_BLAST_DAMAGE = 60
/** Distance from the blast at which bodies feel nothing anymore. */
export const BLAST_REACH = 8
/** Speed in blocks per second a body right next to the blast is thrown away with. */
const MAX_PUSH = 15
/** Share of the push that always lifts, so bodies on the ground leave it instead of sliding. */
const LIFT = .45

/** Share of the blast that reaches a body at `distance`, from 1 at the centre down to 0 at the reach. */
const exposure = (distance: number) => Math.max(0, 1 - distance / BLAST_REACH)

/** Health points a blast takes from a survival character at `distance`; free builders take no damage. */
export function blastDamage(distance: number, survival: boolean): number {
  return survival ? Math.round(MAX_BLAST_DAMAGE * exposure(distance)) : 0
}

/** Velocity a blast gives a body whose centre lies at `offset` from it: away from the blast and upwards. */
export function blastImpulse(offset: Vec3): Vec3 {
  const distance = Math.hypot(...offset)
  const push = MAX_PUSH * exposure(distance)
  if (!push) return [0, 0, 0]
  const [x, y, z] = distance > .01 ? offset.map(value => value / distance) : [0, 1, 0]
  return [x * push, Math.max(y, 0) * push + push * LIFT, z * push]
}

/** What a blast at the cell `center` does to a body standing with its feet at `feet`. */
export interface BlastImpact { damage: number; impulse?: Vec3 }

/** Body centre above the feet, from which distance and direction to a blast are measured. */
const BODY_CENTER = .9

/** Damage and push a blast at the cell `center` deals to the body at `feet`; only survival characters lose health. */
export function blastImpact(center: Vec3, feet: Vec3, survival: boolean): BlastImpact {
  const offset: Vec3 = [feet[0] - center[0] - .5, feet[1] + BODY_CENTER - center[1] - .5, feet[2] - center[2] - .5]
  const impulse = blastImpulse(offset)
  return { damage: blastDamage(Math.hypot(...offset), survival), impulse: impulse.some(Boolean) ? impulse : undefined }
}
