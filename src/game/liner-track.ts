import type { Vec3 } from '../world/grid'
import { smooth } from 'slop3.js/animation/interpolation'

/** Where the liner lies moored: the point amidships on the waterline and the yaw of a look over her bow. */
export interface LinerBerth { readonly position: Vec3; readonly heading: number }

/** The liner under way for one frame. */
export interface LinerFrame {
  position: Vec3
  heading: number
  /** Speed as a share of her cruising speed, for bow wave, wake and smoke. */
  way: number
  /** How far the sailing model has taken the place of the moored ship, from 0 to 1. */
  afloat: number
}

/** Cruising speed in blocks a second. */
export const CRUISE = 18
/** Blocks the tugs haul her off the quay before she has room to swing. */
const OFFING = 30
/** Radians she swings to starboard for the open sea. */
const SWING = .6
const SWING_START = 25
const SWING_RUN = 90
const STEPS = 24

/** Unit vector over the bow of a ship on `heading`, as east and south. */
export const ahead = (heading: number): [number, number] => [-Math.sin(heading), -Math.cos(heading)]
/** Unit vector to starboard of a ship on `heading`, as east and south. */
export const abeam = (heading: number): [number, number] => [Math.cos(heading), -Math.sin(heading)]

const swing = (run: number) => SWING * smooth((run - SWING_START) / SWING_RUN)

/** Blocks run and the share of cruising speed reached `seconds` into an even pull from rest to cruise over `span`. */
export function gatherWay(seconds: number, span: number) {
  const t = Math.min(span, Math.max(0, seconds))
  return { run: CRUISE * t * t / (2 * span), way: t / span }
}

/**
 * The ship `run` blocks along the fairway of a berth. Outward bound (`course` 1) she is hauled `hauled` of the way
 * off the quay to starboard, gathers way ahead and swings to starboard for the open sea. Inward bound (`course` -1)
 * she lies the same distance astern on the mirrored track, swung to port, and straightens as she comes alongside.
 */
export function fairway({ position: [x, y, z], heading }: LinerBerth, run: number, hauled: number, course: 1 | -1) {
  const [sx, sz] = abeam(heading)
  let east = sx * OFFING * hauled, south = sz * OFFING * hauled
  for (let step = 0; step < STEPS; step++) {
    const [ax, az] = ahead(heading - course * swing((step + .5) * run / STEPS))
    east += course * ax * run / STEPS
    south += course * az * run / STEPS
  }
  return { position: [x + east, y, z + south] as Vec3, heading: heading - course * swing(run) }
}

/** Carry a ship straight on over open water at cruising speed. */
export function steamOn({ position: [x, y, z], heading }: LinerBerth, seconds: number): LinerBerth {
  const [ax, az] = ahead(heading)
  return { position: [x + ax * CRUISE * seconds, y, z + az * CRUISE * seconds], heading }
}
