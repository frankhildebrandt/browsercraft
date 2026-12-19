import type { Vec3 } from '../../../grid'
import type { PrefabBuilder } from '../../../prefabs/island/prefab-builder'

type Canvas = Pick<PrefabBuilder, 'box'>

/** The block at a cell of a sculpted body, or nothing where the surroundings stay untouched. */
export type Shape = (x: number, y: number, z: number) => number | undefined

/** Draw one upright column from a rule per height, joining equal neighbours into one box. */
export function column(p: Canvas, x: number, z: number, from: number, to: number,
  blockAt: (y: number) => number | undefined) {
  let start = from, block = blockAt(from)
  for (let y = from + 1; y <= to + 1; y++) {
    const next = y <= to ? blockAt(y) : undefined
    if (next === block && y <= to) continue
    if (block !== undefined) p.box(x, start, z, x, y - 1, z, block)
    start = y
    block = next
  }
}

/** Visit every column of a square around the local axis. */
export function eachColumn(half: number, visit: (x: number, z: number) => void) {
  for (let x = -half; x <= half; x++) for (let z = -half; z <= half; z++) visit(x, z)
}

/** Fill a region from a shape, column by column. */
export function sculpt(p: Canvas, [x0, y0, z0]: Vec3, [x1, y1, z1]: Vec3, shape: Shape) {
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) column(p, x, z, y0, y1, y => shape(x, y, z))
}
