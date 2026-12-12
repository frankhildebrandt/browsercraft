import { Block as B } from '../../../../block-ids'
import { birch, woodVariant } from '../../../../wood-species'
import type { PrefabBuilder } from '../../prefab-builder'

/** Ridge of every house above the floor. The turf falls by one block a step to the valleys three blocks away. */
const RIDGE = 7
const REACH = 3
/** Top of the turf over the passage, which needs three clear blocks of its own. */
const PASSAGE = 5
const verge = woodVariant(B.OakRoof, birch)
/** Middles of the five front houses, their first room row, and the plane of the wooden gables. */
export const FRONT = { axes: [-12, -6, 0, 6, 12], back: 2, facade: 8 } as const
/** Kitchen and larder on both sides of the passage. */
export const WING = { axis: 4, back: -5, front: -1 } as const
/** The back parlour lies across the end of the passage. Its ends are wooden gables. */
export const PARLOUR = { axis: -10, half: 2, gable: 7 } as const
/** Outer edge of the turf beside the front houses. */
export const FLANK = 17
/** Height of the turf bank at one, two and three blocks from the outer walls. */
const BANK = [3, 1, -1] as const

const within = (value: number, from: number, to: number) => value >= from && value <= to

/** Top of the turf roofs over a column, or undefined where no house stands. */
export function roofTop(x: number, z: number) {
  const tops = x === 0 && within(z, PARLOUR.axis + REACH, FRONT.back - 1) ? [PASSAGE] : []
  const cover = (distance: number) => { if (distance <= REACH) tops.push(RIDGE - distance) }
  if (within(z, FRONT.back - 1, FRONT.facade - 1)) for (const axis of FRONT.axes) cover(Math.abs(x - axis))
  if (within(z, WING.back - 1, WING.front + 1)) cover(Math.abs(Math.abs(x) - WING.axis))
  if (Math.abs(x) < PARLOUR.gable) cover(Math.abs(z - PARLOUR.axis))
  return tops.length ? Math.max(...tops) : undefined
}

/** Top of the whole turf body: the roofs, and a bank that leans against their outer walls. */
export function moundTop(x: number, z: number): number | undefined {
  // Between the gables the sods come forward to the yard.
  if (z === FRONT.facade && FRONT.axes.every(axis => Math.abs(x - axis) >= REACH)) return moundTop(x, z - 1)
  if (z >= FRONT.facade || Math.abs(x) > FLANK) return
  // The wooden ends of the parlour stay clear for its window and the back door.
  if (Math.abs(x) >= PARLOUR.gable && Math.abs(z - PARLOUR.axis) <= PARLOUR.half) return
  const roof = roofTop(x, z)
  if (roof !== undefined) return roof
  return BANK.find((_, i) => besideRoof(x, z, i + 1))
}

function besideRoof(x: number, z: number, distance: number) {
  for (let dx = -distance; dx <= distance; dx++) for (let dz = -distance; dz <= distance; dz++) {
    if (roofTop(x + dx, z + dz) !== undefined) return true
  }
  return false
}

/** Pile the sods on one course of stone that follows the ground, and let `growth` grow over everything outside. */
export function turfMound(p: PrefabBuilder, { growth }: { growth: number }) {
  for (let x = -FLANK; x <= FLANK; x++) for (let z = PARLOUR.axis - REACH - BANK.length; z <= FRONT.facade; z++) {
    const top = moundTop(x, z)
    const foot = p.ground(x, z) + 1
    if (top === undefined || top < foot) continue
    const neighbours = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => moundTop(x + dx, z + dz) ?? -Infinity)
    const exposed = Math.max(foot, Math.min(top, ...neighbours) + 1)
    p.post(x, top, z, B.Peat)
    p.box(x, Math.min(exposed, top), z, x, top, z, growth)
    if (neighbours.includes(-Infinity) && foot < top) p.cell(x, foot, z, B.LimestoneAshlar)
  }
}

type Room = { x0: number; x1: number; z0: number; z1: number; floor: number; lining: number }

/** Hollow a room out of the mound. It keeps the slope of its roof, with boards between the air and the sods. */
export function hollow(p: PrefabBuilder, { x0, x1, z0, z1, floor, lining }: Room) {
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const top = moundTop(x, z)!
    p.cell(x, 0, z, floor)
    p.box(x, 1, z, x, top - 2, z, B.Air)
    p.cell(x, top - 1, z, lining)
  }
}

/**
 * A wooden gable five blocks wide that closes a house towards +Z, with birch barge boards along the verge. It stands on
 * its own sill and one block proud of the turf, so the row of peaks shows against the grass.
 */
export function woodenGable(p: PrefabBuilder, { boards, opening }: { boards: number; opening: 'door' | 'window' }) {
  for (let x = -2; x <= 2; x++) {
    const top = RIDGE - Math.abs(x)
    p.post(x, 0, 0, B.LimestoneAshlar)
    p.box(x, 1, 0, x, top, 0, boards)
    p.cell(x, top, 0, B.BirchBoards)
    if (x) p.cell(x, top + 1, 0, verge + (p.rotation + (x < 0 ? 3 : 1)) % 4)
  }
  p.cell(0, RIDGE + 1, 0, B.BirchFence)
  const pane = B.BirchWindow + p.rotation % 2
  p.cell(0, 5, 0, pane)
  if (opening === 'door') {
    for (const x of [-1, 1]) p.box(x, 1, 0, x, 3, 0, B.BirchLog)
    p.cell(0, 3, 0, B.BirchLog)
    p.box(0, 1, 0, 0, 2, 0, B.Air)
  } else for (const x of [-1, 1]) p.box(x, 2, 0, x, 3, 0, pane)
}
