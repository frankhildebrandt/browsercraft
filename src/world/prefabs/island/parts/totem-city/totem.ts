import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Carve a broad brow, paired eyes and a stepped, upturned horn on each side of the pole. */
export function hornedTotem(p: PrefabBuilder, { height, painted }: { height: number; painted: boolean }) {
  p.box(0, 1, 0, 0, height + 1, 0, Block.CedarLog)
  p.cell(0, 2, 0, Block.HideFringe)
  p.box(-1, 1, 0, -1, 2, 0, Block.CedarLog)
  p.box(1, 1, 0, 1, 2, 0, Block.CedarLog)
  p.box(0, 4, 0, 0, 6, 0, Block.PaintedCedar)
  const pigment = painted ? Block.PaintedCedar : Block.CedarLog
  p.box(-1, height - 4, 0, 1, height - 2, 0, pigment)
  p.box(-1, height - 3, 0, 1, height - 3, 0, Block.HideFringe)
  for (const side of [-1, 1]) {
    p.cell(side * 2, height - 2, 0, Block.CedarBoards)
    p.cell(side * 2, height - 1, 0, Block.TealHideRoof + (p.rotation + (side > 0 ? 3 : 1)) % 4)
    p.cell(side, height - 1, 0, Block.PaintedCedar)
    p.cell(side, height, 0, Block.TotemEye)
    p.cell(side, height + 1, 0, Block.CedarBoards)
    p.cell(side * 2, height + 1, 0, Block.Rawhide)
    p.cell(side * 3, height + 1, 0, Block.Rawhide)
    p.cell(side * 3, height + 2, 0, Block.RawhideRoof + (p.rotation + (side > 0 ? 3 : 1)) % 4)
  }
  p.cell(0, height - 1, 1, Block.OchreCanvasRoof + (p.rotation + 2) % 4)
  p.cell(0, height + 2, 0, Block.RootTotem)
}
