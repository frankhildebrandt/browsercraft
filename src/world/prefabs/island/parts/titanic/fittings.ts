import { Block as B } from '../../../../block-ids'
import { watertightDoorId } from '../../../../../blocks/families/watertight-door'
import { AIR, Toward, type ShipCanvas } from './canvas'
import { Deck } from './frame'

/** A ladder against the wall on the given side, with the decks it passes cut open. */
export function ladder(c: ShipCanvas, x: number, s: number, foot: number, head: number, wall: number) {
  c.fill(x, foot, s, x, head, s, c.facing(B.IronLadder, wall))
}

/** A sliding watertight door in a transverse bulkhead at tank-top level. */
export function watertightDoor(c: ShipCanvas, x: number, s: number, open: boolean, level: number = Deck.tankTop) {
  for (const upper of [false, true]) c.set(x, level + 1 + Number(upper), s, watertightDoorId(c.bearing, upper, open))
}

/** Hang ceiling lamps under the deckhead above `level` at every listed point. */
export function lamps(c: ShipCanvas, ceiling: number, points: Iterable<readonly [x: number, s: number]>) {
  for (const [x, s] of points) c.set(x, ceiling, s, B.ElectricLamp)
}

/**
 * Stack straight flights between the listed deck levels. Every flight climbs aft from `s` (or forward when
 * `toward` says so), one block per tread, and leaves the well open above it. Closed `stringer` panels on both
 * sides carry the treads, so a flight stands without filling the headroom of the one below it.
 */
export function stairTower(c: ShipCanvas, x0: number, x1: number, s: number, levels: readonly number[],
  stairs: number = B.OakStairs, toward: number = Toward.aft, stringer: number = B.WoodPaneling) {
  const step = toward === Toward.aft ? 1 : -1
  const tread = c.facing(stairs, toward)
  for (let flight = 0; flight + 1 < levels.length; flight++) {
    const foot = levels[flight], rise = levels[flight + 1] - foot
    for (let i = 0; i < rise; i++) {
      c.fill(x0, foot + 1 + i, s + step * i, x1, foot + 1 + i, s + step * i, tread)
      for (const x of [x0 - 1, x1 + 1]) c.fill(x, foot + 1, s + step * i, x, foot + 1 + i, s + step * i, stringer)
      c.fill(x0, foot + 2 + i, s + step * i, x1, foot + rise + 2, s + step * i, AIR)
    }
  }
}
