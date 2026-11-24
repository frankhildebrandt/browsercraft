import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Build an open-sided wind tower with grouped fins and a shaded vent grille. */
export function windcatcher(p: PrefabBuilder, { height, masonry, trim }: { height: number; masonry: number; trim: number }) {
  p.box(-1, 0, -1, 1, height, 1, masonry)
  for (const side of [-1, 1]) {
    p.box(0, height - 3, side, 0, height - 1, side, Block.Air)
    p.box(side, height - 3, 0, side, height - 1, 0, Block.Air)
    for (const z of [-1, 1]) p.box(side, height - 3, z, side, height, z, trim)
  }
  p.cell(0, height - 2, 0, Block.CopperGrille)
  p.box(-2, height + 1, -2, 2, height + 1, 2, trim)
  p.box(-1, height + 2, -1, 1, height + 2, 1, masonry)
  p.cell(0, height + 3, 0, Block.MemorialFinial)
}
