import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'

/** Frame a submerged passage with two whole blocks of swimming clearance. */
export function drownedPortico(p: PrefabBuilder, { width, broken = false }: { width: number; broken?: boolean }) {
  const { stone, trim } = p.palette
  for (const side of [-1, 1]) {
    const x = side * width
    p.cell(x, 1, 0, Block.TideLimestone)
    p.cell(x, 2, 0, broken && side > 0 ? Block.Water : stone)
    if (!broken || side < 0) p.box(x, 3, 0, x - side, 3, 0, trim)
  }
  if (broken) return
  p.box(1 - width, 3, 0, width - 1, 3, 0, stone)
  p.cell(0, 3, 0, Block.ShellRelief)
}
