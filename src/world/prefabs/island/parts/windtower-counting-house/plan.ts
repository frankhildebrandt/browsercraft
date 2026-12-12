import type { PrefabBuilder } from '../../prefab-builder'

/**
 * Outer wall planes of the house, the open court in its middle, the wind tower on a rear corner and the reception
 * room above the entrance wing. `roof` is the height of the roof slab, `upper.roof` that of the second storey.
 */
export const HOUSE = { x: 9, z: 10, roof: 5 } as const
export const COURT = { x: 3, z: 4 } as const
export const TOWER = { x: -7, z: -8, half: 2, slit: 14, top: 20 } as const
export const UPPER = { x: 7, z0: 5, z1: 10, roof: 10 } as const

export interface CountingStyle {
  /** Plaster between the piers. */
  readonly infill: number
  /** Leaded panes over the windows of the reception room. */
  readonly glass: number
}

/** Draw the house with its tower on the negative X side; `side` −1 mirrors the whole plan to the other corner. */
export class HouseFrame {
  constructor(readonly p: PrefabBuilder, private readonly side: 1 | -1) {}

  at(x: number, y: number, z: number): [number, number, number] { return [this.side * x, y, z] }

  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, block: number) {
    this.p.box(this.side * x0, y0, z0, this.side * x1, y1, z1, block)
  }

  cell(x: number, y: number, z: number, block: number) { this.p.cell(this.side * x, y, z, block) }
  post(x: number, y: number, z: number, block: number) { this.p.post(this.side * x, y, z, block) }

  /** A block rising towards `dir`: 0 +Z, 1 −X, 2 −Z, 3 +X in the unmirrored plan. */
  facing(block: number, dir: number) {
    return block + (this.p.rotation + (this.side < 0 && dir % 2 ? 4 - dir : dir)) % 4
  }

  /** A pane in a wall along X or along Z. */
  pane(block: number, along: 'x' | 'z') { return block + (this.p.rotation + Number(along === 'z')) % 2 }

  workspot(chore: Parameters<PrefabBuilder['workspot']>[0], x: number, z: number, [tx, tz]: readonly [number, number], y: number) {
    this.p.workspot(chore, this.side * x, z, [this.side * tx, tz], y)
  }
}
