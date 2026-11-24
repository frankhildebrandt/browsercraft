import { cliffWinchId, type BridgeSpan } from '../../../../../blocks/families/cliff-winch'
import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

interface Ravine {
  width: number
  span: BridgeSpan
  depth: number
  rim: number
}

/** Cut a traversable ravine and reserve the empty cells swept by the folding bridge. */
export function ravine(p: PrefabBuilder, { width: w, span, depth, rim }: Ravine) {
  const end = 1 - span, recovery = w - 2
  p.box(-w, -depth, end + 1, w, -depth, 1, Block.SandstoneAshlar)
  p.box(-w, 1 - depth, end + 1, w, 4, 1, Block.Air)
  for (const z of [end, 2]) {
    p.box(-w, 1 - depth, z, w, -1, z, Block.Sandstone)
    p.box(-w, -2, z, w, -2, z, Block.AmberClay)
    p.box(-w, 0, z, w, 0, z, rim)
    for (const side of [-1, 1]) {
      p.box(side * 3, 1, z, side * (w - 1), 1, z, Block.RidgeRope)
      p.cell(side * 3, 1, z, Block.CopperPanel)
      p.cell(side * 3, 2, z, Block.CopperLantern)
    }
  }
  p.box(recovery, 1 - depth, 1, recovery, 0, 1, Block.LarchLadder + p.rotation)
  p.cell(recovery, 1, 2, Block.Air)
  p.lantern(recovery - 1, 1 - depth, 1)
  p.cell(0, 1, 2, cliffWinchId(span, (p.rotation + 2) % 4))
}
