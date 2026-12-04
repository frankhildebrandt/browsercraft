import birchDoor from '../../../../../blocks/definitions/doors/birch-door'
import oakDoor from '../../../../../blocks/definitions/doors/oak-door'
import redwoodDoor from '../../../../../blocks/definitions/doors/redwood-door'
import type { DoorBlock } from '../../../../../blocks/families/door-block'
import { Block as B } from '../../../../block-ids'
import { AIR, Toward, type ShipCanvas } from './canvas'
import { plated } from './hull'

/** One tween deck: its floor level and the highest cell below the next deck. */
export interface Tween { readonly level: number; readonly top: number }
export type Roll = (tag: number, x: number, s: number) => number
export type Klass = 1 | 2 | 3

const lining: Record<Klass, number> = { 1: B.WoodPaneling, 2: B.OchrePanel, 3: B.WhiteStrake }
const cabinDoors: Record<Klass, DoorBlock> = { 1: redwoodDoor, 2: oakDoor, 3: birchDoor }
const serviceDoor = birchDoor
export const carpets = [B.RedCarpet, B.BlueCarpet, B.MossCarpet] as const

/** A straight partition from the floor to the deckhead. */
export function partition(c: ShipCanvas, { level, top }: Tween, x0: number, s0: number, x1: number, s1: number, block: number) {
  c.fill(x0, level + 1, s0, x1, top, s1, block)
}

/** Empty a space down to its floor and lay a new floor covering. */
export function clearRoom(c: ShipCanvas, { level, top }: Tween, x0: number, s0: number, x1: number, s1: number, floor: number = B.Linoleum) {
  c.fill(x0, level + 1, s0, x1, top, s1, AIR)
  c.fill(x0, level, s0, x1, level, s1, floor)
}

/** Walls round a rectangle, for rooms that stand free of the hull. */
export function enclose(c: ShipCanvas, tween: Tween, x0: number, s0: number, x1: number, s1: number, block: number) {
  for (const x of [x0, x1]) partition(c, tween, x, s0, x, s1, block)
  for (const s of [s0, s1]) partition(c, tween, x0, s, x1, s, block)
}

/** An open doorway, two blocks high. */
export function door(c: ShipCanvas, { level }: Tween, x: number, s: number) {
  c.fill(x, level + 1, s, x, level + 2, s, AIR)
}

/** A closed door in a fore-and-aft wall, its panel on the side of the room it shuts. */
function hangDoor(c: ShipCanvas, { level }: Tween, x: number, s: number, kind: DoorBlock, room: number) {
  c.door(x, level + 1, s, kind, room > 0 ? Toward.starboard : Toward.port)
}

/** Lay a rug on the deck of a space. A rug is a thin covering that carries nobody, so the floor stays beneath it. */
export function layRug(c: ShipCanvas, { level }: Tween, x0: number, s0: number, x1: number, s1: number, rug: number) {
  c.fill(x0, level + 1, s0, x1, level + 1, s1, rug)
}

/** Innermost free cell beside the shell plating along a run of stations. */
function shipSide(level: number, from: number, to: number) {
  let half = Infinity
  for (let s = from; s <= to; s++) half = Math.min(half, plated(s, level + 1))
  return half - 1
}

interface CabinRow {
  readonly tween: Tween
  /** -1 for port, 1 for starboard. */
  readonly side: number
  /** Athwartships position of the corridor wall. */
  readonly wall: number
  /** Outermost cabin cell where a deckhouse ends before the ship's side. */
  readonly outer?: number
  readonly from: number
  readonly to: number
  readonly klass: Klass
  readonly roll: Roll
}

function furnish(c: ShipCanvas, { tween, side, klass, roll }: CabinRow, inner: number, outer: number, s: number, length: number) {
  const { level, top } = tween
  const x = side * outer
  if (klass === 1) layRug(c, tween, side * inner, s, x, s + length - 1, carpets[Math.floor(roll(81, x, s) * carpets.length)])
  c.bed(x, level + 1, s, Toward.aft)
  c.set(side * (inner + 2), top, s + 1, B.ElectricLamp)
  if (klass === 3) {
    if (outer - inner >= 3) c.bed(side * (outer - 3), level + 1, s, Toward.aft)
    return
  }
  if (length >= 4) c.set(x, level + 1, s + length - 1, c.facing(B.Washstand, Toward.aft))
  if (klass === 1) c.set(side * (inner + 1), level + 1, s + length - 1, c.facing(B.WickerChair, side > 0 ? Toward.starboard : Toward.port))
  if (roll(82, x, s) < .45) c.set(side * (outer - 2), level + 1, s + length - 1, B.SteamerTrunk)
}

/** A row of cabins between the corridor wall and the ship's side, one door each. */
export function cabinRow(c: ShipCanvas, row: CabinRow) {
  const { tween, side, wall, from, to, klass } = row
  const pitch = klass === 1 ? 5 : klass === 2 ? 4 : 3
  partition(c, tween, side * wall, from, side * wall, to, lining[klass])
  for (let s = from; s + pitch <= to + 1; s += pitch) {
    const outer = Math.min(row.outer ?? Infinity, shipSide(tween.level, s, s + pitch))
    if (outer < wall + 3) continue
    partition(c, tween, side * (wall + 1), s, side * outer, s, lining[klass])
    hangDoor(c, tween, side * wall, s + 2, cabinDoors[klass], side)
    furnish(c, row, wall + 1, outer, s + 1, pitch - 1)
  }
  partition(c, tween, side * (wall + 1), to, side * shipSide(tween.level, to, to), to, lining[klass])
}

type InboardUse = 'bath' | 'pantry' | 'berth'
const inboardUses: readonly InboardUse[] = ['bath', 'pantry', 'berth', 'bath']

/** Bathrooms, pantries and inside berths between the two corridors, opening to alternate sides. */
export function inboardRooms(c: ShipCanvas, tween: Tween, from: number, to: number, roll: Roll, half = 3) {
  const { level, top } = tween
  for (let s = from; s + 5 <= to; s += 5) {
    enclose(c, tween, -half - 1, s, half + 1, s + 5, B.WhiteStrake)
    const side = roll(83, 0, s) < .5 ? -1 : 1
    hangDoor(c, tween, side * (half + 1), s + 2, serviceDoor, -side)
    c.set(0, top, s + 2, B.ElectricLamp)
    const use = inboardUses[Math.floor(roll(84, 0, s) * inboardUses.length)]
    if (use === 'bath') {
      c.fill(-half, level, s + 1, half, level, s + 4, B.BlueCeramic)
      c.fill(-side * half, level + 1, s + 1, -side * half, level + 1, s + 2, B.BathStone)
      c.set(-side * half, level + 1, s + 4, c.facing(B.Washstand, Toward.aft))
    } else if (use === 'pantry') {
      c.fill(-side * half, level + 1, s + 1, -side * half, top, s + 4, B.Bookcase)
      c.set(0, level + 1, s + 4, B.FreightCrate)
      c.set(-side, level + 1, s + 4, B.CeramicJug)
    } else {
      c.bed(-side * half, level + 1, s + 1, Toward.aft)
      c.set(-side * half, level + 1, s + 4, B.SteamerTrunk)
    }
  }
}

/** Corridor lamps along both sides of a deck, wherever the hull is wide enough for the corridor beneath them. */
export function corridorLamps(c: ShipCanvas, { level, top }: Tween, x: number, from: number, to: number) {
  for (let s = from + 3; s <= to; s += 8) if (plated(s, level + 1) > x) c.pair(x, top, s, B.ElectricLamp)
}
