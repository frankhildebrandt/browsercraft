import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import type { AbbeyPlan } from './plan'

/** Cut tall pointed windows into a wall in its local plane. */
export function abbeyLancets(p: PrefabBuilder, { panes, damaged = false, height }:
  { panes: AbbeyPlan['panes']; damaged?: boolean; height: number }) {
  for (const x of [-1, 0, 1]) {
    for (let y = 0; y < height - Math.abs(x); y++) {
      const color = y === 0 || x === 0 && y === height - 1 ? panes[2] : x === 0 ? panes[0] : panes[1]
      p.cell(x, y, 0, damaged && x > 0 && y > 0 && y < 3 ? Block.Air : color + p.rotation % 2)
    }
  }
}

/** Trace a leaded rosette around a seed-selected emblem. */
export function abbeyRose(p: PrefabBuilder, { emblem, panes }: Pick<AbbeyPlan, 'emblem' | 'panes'>) {
  for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) {
    const radius = x * x + y * y
    if (radius > 10) continue
    const symbol = emblem === 'Nebelkrone' ? Math.abs(x) <= 1 && y <= 0 || y === 1 && x !== 0
      : emblem === 'Sturmstern' ? x === 0 || y === 0 : radius <= 2
    const color = radius >= 8 ? panes[1] : symbol ? panes[2] : panes[0]
    p.cell(x, y, 0, color + p.rotation % 2)
  }
}
