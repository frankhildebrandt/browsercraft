import type { PrefabBuilder } from '../../prefab-builder'

/** Which way the plan is drawn: 1 puts the stair from the meadow on the local +X end, -1 mirrors it. */
export type Side = 1 | -1

/** Floors of the two lanes below the meadow, which lies at height 0. */
export const LANES = { upper: -5, lower: -10 } as const

/**
 * Rows of the plan from the uphill bank to the parapet above the fall. Each lane ends at the rock face behind it:
 * the face at `upperFace` rises to the meadow, the face at `lowerFace` carries the edge of the upper lane.
 */
export const ROWS = { bank: 11, meadowBack: 10, rockBack: 9, upperFace: 2, lowerFace: -2, parapet: -7 } as const

/** Half the length of the cut. The end walls stand on this column. */
export const HALF = 15

/** The stair slot from the meadow through the upper rock face. */
export const SLOT = { west: 12, east: 13, top: 7, foot: 3 } as const

/** The open stair along the lower rock face, from its landing beside the upper lane down into the lower one. */
export const STAIR = { landing: -14, first: -13, last: -9, front: -4, back: -3, cheek: -5 } as const

interface Door {
  readonly x: number
  /** A real door opens into a chamber. The others are painted on solid rock. */
  readonly leaf?: 'ajar' | 'shut'
}

export interface Chamber { readonly west: number; readonly east: number }

/** A row of doors in one rock face. `light` lists glazed windows and `sham` painted ones. */
export interface Terrace {
  readonly floor: number
  readonly face: number
  readonly doors: readonly Door[]
  readonly light: readonly number[]
  readonly sham: readonly number[]
  readonly awning: readonly [from: number, to: number]
  readonly lamps: readonly number[]
}

/** Least fall from the bank to the parapet that leaves the lower doors in view, and the row where the view must be free. */
const MIN_FALL = 6, VIEW = -20
/** Columns on either side of the middle where no ridge may rise above the lower doors. */
const FRONT = 10

/** Every chamber reaches this many rows into the rock and is three blocks high. */
export const DEPTH = 5

export const CHAMBERS = {
  watch: { west: -9, east: -5 }, chalk: { west: -1, east: 4 }, dovecote: { west: 6, east: 10 },
  bakery: { west: -6, east: -2 }, cellar: { west: 2, east: 5 }, bolts: { west: 9, east: 13 },
} as const satisfies Record<string, Chamber>

export const UPPER: Terrace = {
  floor: LANES.upper, face: ROWS.upperFace,
  doors: [{ x: -12 }, { x: -8, leaf: 'shut' }, { x: -3 }, { x: 0, leaf: 'shut' }, { x: 7, leaf: 'ajar' }],
  light: [-6, 2, 3], sham: [-10, 5], awning: [-14, 5], lamps: [-5, 4],
}

export const LOWER: Terrace = {
  floor: LANES.lower, face: ROWS.lowerFace,
  doors: [{ x: -5, leaf: 'ajar' }, { x: 0 }, { x: 3, leaf: 'shut' }, { x: 7 }, { x: 10, leaf: 'shut' }],
  light: [-3, 5, 12], sham: [-1, 8], awning: [-8, 14], lamps: [-2, 14],
}

const samples = [-12, -6, 0, 6, 12]
const median = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)]

export interface HillFit {
  /** Local height of the meadow. */
  readonly meadow: number
  /** Whether the ground falls far enough below the bank, and keeps falling, to show both rows of doors. */
  readonly open: boolean
}

/**
 * Two lanes need ten blocks of fall. On a gentler slope the meadow rises above the bank and the lower lane sinks
 * into the ground. On a steeper one the meadow is cut into the bank and the parapet stands on a wall of rock.
 */
export function fitHill(p: PrefabBuilder): HillFit {
  const height = (z: number) => median(samples.map(x => p.ground(x, z)))
  const bank = height(ROWS.bank), below = height(ROWS.parapet - 1)
  const meadow = Math.min(bank + 3, Math.max(bank - 2, below - LANES.lower))
  let ridge = -Infinity
  for (let x = -FRONT; x <= FRONT; x++) ridge = Math.max(ridge, p.ground(x, ROWS.parapet - 1))
  const hidden = ridge > meadow + LANES.lower + 3
  return { meadow, open: !hidden && bank - below >= MIN_FALL && height(VIEW) < below }
}
