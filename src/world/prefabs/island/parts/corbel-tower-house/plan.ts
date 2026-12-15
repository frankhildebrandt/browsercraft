import { Block as B } from '../../../../block-ids'
import { regionalBlockIds } from '../../../../regional-block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Floor-to-floor height of every storey in wings and tower. */
export const STOREY = 5
/** Outer wall lines. The wings share walls with each other and with the tower; the court fills the rest. */
export const HOUSE = { x0: -9, x1: 4, z0: -10, z1: -5 } as const
export const BAKERY = { x0: -9, x1: -4, z0: -5, z1: 4 } as const
export const KEEP = { x: 7, z: -9, half: 3 } as const
export const COURT = { x0: -9, x1: 10, z1: 9, wall: 3 } as const

/** Ribbed basalt of the cornices and of every other ceiling beam. */
export const RIBBED = regionalBlockIds.basaltwueste
/** Doorway column of the house front, above each other in both storeys. */
export const DOOR = -2

export interface Finish {
  /** Light mineral wash that draws the edges of the black masonry. */
  readonly wash: number
  readonly drawing: 'Geschossbänder' | 'Eckquader'
  /** Thin cloth over the resting place in the court. */
  readonly sail: number
  readonly storeys: number
}

/** One masonry cell: black brick, with washed storey bands or washed quoins at the corners. */
export function masonry(p: PrefabBuilder, { wash, drawing }: Finish, x: number, y: number, z: number, fromCorner: number) {
  const washed = drawing === 'Geschossbänder' ? y > 0 && y % STOREY === 0
    : y > 0 && (fromCorner === 0 || fromCorner === 1 && y % 4 === 0)
  p.cell(x, y, z, washed ? wash : B.BasaltBricks)
}

/** Raise the four walls of a rectangular block between two levels. */
export function shell(p: PrefabBuilder, finish: Finish, [x0, z0, x1, z1]: readonly [number, number, number, number], y0: number, y1: number) {
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const dx = Math.min(x - x0, x1 - x), dz = Math.min(z - z0, z1 - z)
    if (Math.min(dx, dz) > 0) continue
    for (let y = y0; y <= y1; y++) masonry(p, finish, x, y, z, Math.max(dx, dz))
  }
}

/** A floor of stone beams: basalt ribs and tuff lie side by side and show as stripes from below. */
export function beamFloor(p: PrefabBuilder, x0: number, z0: number, x1: number, z1: number, y: number) {
  for (let x = x0; x <= x1; x++) p.box(x, y, z0, x, y, z1, x % 2 ? RIBBED : B.TuffBricks)
}

/** A window slit two blocks high between washed jambs. `along` is the axis the wall runs on. */
export function slit(p: PrefabBuilder, { wash }: Finish, x: number, y: number, z: number, along: 'x' | 'z') {
  const [dx, dz] = along === 'x' ? [1, 0] : [0, 1]
  for (const s of [-1, 1]) p.box(x + s * dx, y, z + s * dz, x + s * dx, y + 1, z + s * dz, wash)
  p.box(x, y, z, x, y + 1, z, B.StoneWindow + (p.rotation + dz) % 2)
}

/** Open a one-wide doorway under a polished lintel. */
export function doorway(p: PrefabBuilder, x: number, y: number, z: number) {
  p.box(x, y, z, x, y + 1, z, B.Air)
  p.cell(x, y + 2, z, B.PolishedObsidian)
}
