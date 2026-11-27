import type { Vec3 } from '../../world/grid'
import { hashAt } from '../../world/noise'

/** Seconds a lit charge burns before it goes off. */
export const FUSE_SECONDS = 4
const CHAIN_FUSE = [.4, 1.2] as const
/** Seconds between two white pulses of a burning charge, and the shorter beat of its last second. */
const PULSE = .25
const LAST_PULSE = .1
const LAST_SECOND = 1

/** Seconds a charge set off by another blast burns, seeded per cell between 0.4 and 1.2. */
export function chainFuse([x, y, z]: Vec3, seed: number): number {
  const [shortest, longest] = CHAIN_FUSE
  return shortest + hashAt(x, y, z, seed + 9091) * (longest - shortest)
}

/** White flash of a burning charge with `remaining` seconds left, from 0 to 1: a pulse every beat, faster at the end. */
export function fuseFlash(remaining: number): number {
  const beat = remaining > LAST_SECOND ? PULSE : LAST_PULSE
  const phase = (((FUSE_SECONDS - remaining) % beat) + beat) % beat / beat
  return Math.max(0, Math.cos(phase * Math.PI * 2)) ** 3
}
