import type { Vec3 } from '../../../grid'
import type { PrefabBuilder } from '../../../prefabs/island/prefab-builder'
import { line } from '../drawing/line'
import type { Shape } from '../drawing/sculpt'

type Curve = (t: number) => Vec3

/** Estimate how finely a curve has to be walked so that its cells stay close. */
function strides(path: Curve) {
  let length = 0
  for (let i = 0; i < 12; i++) {
    const [ax, ay, az] = path(i / 12), [bx, by, bz] = path((i + 1) / 12)
    length += Math.hypot(bx - ax, by - ay, bz - az)
  }
  return Math.max(1, Math.ceil(length * 2))
}

/** Draw a limb along a curve from t = 0 to 1 with a radius that may taper; its core joins face to face. */
export function limb(p: Pick<PrefabBuilder, 'cell'>, path: Curve, radius: (t: number) => number, shape: Shape) {
  const cells = new Map<string, Vec3>()
  const steps = strides(path)
  let last: Vec3 | undefined
  for (let i = 0; i <= steps; i++) {
    const [cx, cy, cz] = path(i / steps), r = radius(i / steps), reach = Math.ceil(r)
    const middle: Vec3 = [Math.round(cx), Math.round(cy), Math.round(cz)], [mx, my, mz] = middle
    for (const cell of line(last ?? middle, middle)) cells.set(cell.join(), cell)
    last = middle
    for (let x = mx - reach; x <= mx + reach; x++) for (let y = my - reach; y <= my + reach; y++) {
      for (let z = mz - reach; z <= mz + reach; z++) {
        if (Math.hypot(x - cx, y - cy, z - cz) <= r) cells.set([x, y, z].join(), [x, y, z])
      }
    }
  }
  for (const [x, y, z] of cells.values()) {
    const block = shape(x, y, z)
    if (block !== undefined) p.cell(x, y, z, block)
  }
}

/** A quadratic arc from `a` to `b`, pulled towards `via`. */
export const arc = (a: Vec3, via: Vec3, b: Vec3): Curve => t => {
  const u = 1 - t
  const at = (i: 0 | 1 | 2) => u * u * a[i] + 2 * u * t * via[i] + t * t * b[i]
  return [at(0), at(1), at(2)]
}
