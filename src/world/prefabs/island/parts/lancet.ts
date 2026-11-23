import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'

/** Build a pointed, load-bearing arch around a hollow opening. */
export function lancet(p: PrefabBuilder, { halfSpan, shoulder, glass = false }:
  { halfSpan: number; shoulder: number; glass?: boolean }) {
  for (let x = -halfSpan; x <= halfSpan; x++) {
    const inset = halfSpan - Math.abs(x)
    const height = shoulder + inset
    const base = inset === 0 ? 0 : height - 1
    p.box(x, base, 0, x, height, 0, Block.CryptMasonry)
    if (glass && inset > 0) p.box(x, 0, 0, x, base - 1, 0, Block.Witchglass)
  }
  p.cell(0, shoulder + halfSpan + 1, 0, Block.OssuaryRelief)
}
