import { blocks } from '../blocks/catalog'
import { architectureDirections } from '../blocks/geometry'
import { bedPartner } from '../world/bed'
import { Block } from '../world/block-ids'
import type { Vec3 } from '../world/grid'
import { DAY_LENGTH } from '../world/night-sky'
import type { Pose } from './player'

export const REST_KINDS = ['seat', 'bed'] as const
export type RestKind = typeof REST_KINDS[number]
/** A figure sitting or lying: the heading of its body, while the head still looks about freely. */
export interface Rest { kind: RestKind; yaw: number }
/** Where a figure comes to rest: the seat point or the heels of a lying figure, and the view it settles into. */
export interface RestSpot { pose: Pose; rest: Rest }

const SEATED_EYE = .74
const LYING_EYE = .12
const LYING_EYE_REACH = 1.56
const LYING_PITCH = 1.1
/** Distance of the heels from the middle of the foot half of a bed, towards its foot end. */
const FOOT_INSET = .38
/** Height of a lying figure's heels above the mattress, so that the back rests on it and the head on the pillow. */
const LYING_LIFT = .15
/** Seconds every figure on an island lies in bed before the night passes. */
export const FALL_ASLEEP = 3

/** Whether a figure can sit or lie on `block`. */
export const offersRest = (block: number) => blocks[block]?.rest !== undefined

export const isNight = (time: number) => time >= DAY_LENGTH / 2

/** Lie on the back along both halves of the bed, feet at the foot end and the head on the pillow. */
function lyingSpot(cell: Vec3, block: number, height: number): RestSpot | undefined {
  const partner = bedPartner(cell, block)
  if (!partner) return
  const offset = block - Block.Bed
  const [fx, fy, fz] = offset < 4 ? cell : partner.cell
  const [dx, dz] = architectureDirections[offset % 4]
  const yaw = Math.atan2(dx, dz)
  const position: Vec3 = [fx + .5 - dx * FOOT_INSET, fy + height + LYING_LIFT, fz + .5 - dz * FOOT_INSET]
  return { pose: { position, yaw, pitch: LYING_PITCH }, rest: { kind: 'bed', yaw } }
}

/**
 * Where a figure looking along `view` comes to rest on the block at `cell`, or undefined when the block is
 * neither a seat nor a bed. Furniture with a back turns the sitter; a stool leaves the heading as it is.
 */
export function restSpot(cell: Vec3, block: number, view: Pick<Pose, 'yaw' | 'pitch'>): RestSpot | undefined {
  const rest = blocks[block]?.rest
  if (!rest) return
  if (rest.kind === 'bed') return lyingSpot(cell, block, rest.height)
  const yaw = rest.yaw ?? view.yaw
  return { pose: { position: [cell[0] + .5, cell[1] + rest.height, cell[2] + .5], yaw, pitch: view.pitch }, rest: { kind: 'seat', yaw } }
}

/** The eye of a resting figure: above the seat, or on the pillow behind the heels of a lying figure. */
export function restEye([x, y, z]: Vec3, { kind, yaw }: Rest): Vec3 {
  if (kind === 'seat') return [x, y + SEATED_EYE, z]
  return [x + Math.sin(yaw) * LYING_EYE_REACH, y + LYING_EYE, z + Math.cos(yaw) * LYING_EYE_REACH]
}

/** Whether a figure reported at `position` still rests where it settled at `spot`. */
export function staysAt(position: Vec3, spot: Vec3) {
  return position.every((value, axis) => Math.abs(value - spot[axis]) < .01)
}

/** What a figure learns when it lies down: whether the night will pass and what it still waits for. */
export function bedtimeNotice(time: number, othersAwake: boolean) {
  if (!isNight(time)) return 'Du ruhst dich aus. Die Nacht verschläfst du erst nach Sonnenuntergang.'
  return othersAwake ? 'Du legst dich schlafen. Die Nacht vergeht, sobald alle auf der Insel im Bett liegen.' : 'Du schläfst ein.'
}
