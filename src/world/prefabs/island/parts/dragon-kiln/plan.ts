import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Rows of the level terrace uphill, the depth of a chamber and of the fire head, and the yard below it. */
export const TERRACE: Readonly<Record<'west' | 'east' | 'back' | 'front', number>> = { west: -12, east: 10, back: 11, front: 20 }
const CHAMBER = 5, HEAD = 4
export const YARD_DEPTH = 4
/** Steepest drop between two chambers, so that every flight fits beside a level strip. */
const MAX_DROP = 2

/** One section of the kiln: a chamber or, at the foot, the fire head. Uphill is +z. */
export interface Bay {
  /** Row of the lower partition wall, which belongs to this bay's floor. */
  readonly z0: number
  readonly z1: number
  readonly floor: number
  /** Blocks this floor lies below the next bay uphill, climbed by stairs in the uppermost rows. */
  readonly drop: number
  /** Eaves of the shelter roof; they step down with the floor uphill, so each roof laps over the next. */
  readonly eaves: number
  /** Brickwork above the vault. */
  readonly crown: number
}

type Site = Pick<PrefabBuilder, 'ground'>

/** Height of the terrace relative to the surveyed base: just above the highest ground it covers. */
export function terraceLevel(p: Site) {
  let high = -Infinity
  for (let x = TERRACE.west; x <= TERRACE.east; x++) {
    for (let z = TERRACE.back; z <= TERRACE.front + 1; z++) high = Math.max(high, p.ground(x, z))
  }
  return Math.min(0, high + 1)
}

/**
 * Step the chambers down the slope. Every floor seeks the ground under its middle but always drops by one or
 * two blocks, so the kiln keeps its fall on level ground, where it digs in, and stands on a plinth on steep slopes.
 */
export function planBays(p: Site, chambers: number): readonly Bay[] {
  const bays: Bay[] = []
  let uphill = 1, z1 = TERRACE.back - 1
  for (let i = 0; i <= chambers; i++) {
    const z0 = z1 - (i === chambers ? HEAD : CHAMBER) + 1
    const natural = p.ground(0, Math.round((z0 + z1) / 2)) + 1
    const floor = i === 0 ? 0 : Math.max(uphill - MAX_DROP, Math.min(uphill - 1, natural))
    bays.push({ z0, z1, floor, drop: i === 0 ? 0 : uphill - floor, eaves: uphill + 3, crown: uphill + 4 })
    uphill = floor
    z1 = z0 - 1
  }
  return bays
}

/** Height of the walking surface in a row of the bay, and whether a stair carries it. */
export function tread({ z1, floor, drop }: Bay, z: number) {
  const step = drop - (z1 - z)
  return { y: floor + Math.max(0, step), stair: step > 0 }
}

/** Lay level floor and the flight to the next bay uphill across the columns `x0` to `x1`. */
export function bayLane(p: PrefabBuilder, bay: Bay, x0: number, x1: number, { paving, stair }: { paving: number; stair: number }) {
  for (let z = bay.z0; z <= bay.z1; z++) {
    const step = tread(bay, z)
    for (let x = x0; x <= x1; x++) {
      p.post(x, step.y, z, p.palette.stone)
      p.cell(x, step.y, z, step.stair ? stair + p.rotation % 4 : paving)
    }
  }
}

/** Open a column of hillside above a floor and leave at least `height` blocks of headroom. */
export function clearAbove(p: PrefabBuilder, x: number, z: number, floor: number, height = 3) {
  p.box(x, floor + 1, z, x, Math.max(floor + height, p.ground(x, z)), z, Block.Air)
}
