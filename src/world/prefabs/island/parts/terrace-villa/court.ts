import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Shape a guarded, shallow bath with its source at the remote edge. */
export function terraceBath(p: PrefabBuilder, { halfPool, mossed }: { halfPool: number; mossed: boolean }) {
  const rim = halfPool + 1
  p.box(-rim, -1, -1, rim, 0, 2, Block.TideLimestone)
  p.box(-halfPool, -1, 0, halfPool, -1, 1, Block.TideMosaic)
  p.box(-halfPool, 0, 0, halfPool, 0, 1, Block.Water)
  p.cell(0, 1, -1, Block.BathStone)
  for (const side of [-1, 1]) {
    p.cell(side * rim, 1, 0, Block.StonePlanter)
    p.cell(side * rim, 2, 0, mossed ? Block.GlowMoss : Block.Moonbell)
    p.cell(side * (rim + 1), 1, 1, Block.GreenCeramic)
    p.cell(side * (rim + 1), 2, 1, Block.PaperLantern)
  }
}
