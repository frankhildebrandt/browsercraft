import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Hang a folded dispatch from the gable and socket the post's copper-nibbed quill above it. */
export function postSign(p: PrefabBuilder, center: number, half: number) {
  const z = 14
  p.box(center - 4, 1, z, center + 4, 5, z, B.IvoryTile)
  p.box(center - 4, 0, z, center + 4, 0, z, B.EbonyBoards)
  p.box(center - 4, 6, z, center + 4, 6, z, B.EbonyBoards)
  for (let d = 0; d <= 4; d++) {
    for (const side of [-1, 1]) p.cell(center + side * d, 2 + Math.floor(d * .75), z, B.ClayRoofTile)
  }
  p.cell(center, 2, z, B.RussetHide)
  p.cell(center, 3, z, B.CoralCeramic)
  p.cell(center, 3, z + 1, B.BronzeMedallion)
  for (const x of [center - 4, center + 4]) p.cell(x, 0, z + 1, B.CopperLantern)
  const base = 6 + Math.floor((half + 1) * .72)
  for (let i = 0; i <= 10; i++) {
    const x = center - Math.floor(i * .68), y = base + i
    const breadth = Math.min(i - 2, 10 - i, 3)
    if (breadth > 0) {
      p.box(x - breadth, y, 11, x - 1, y, 11, i === 6 ? B.TealHide : B.CanvasLinen)
      if (i !== 7) p.box(x + 1, y, 11, x + breadth, y, 11, i === 5 ? B.TealHide : B.Rawhide)
    }
    p.cell(x, y, 11, i < 3 ? B.CopperPanel : B.CanvasOchre)
    if (i > 0) p.cell(x, y - 1, 11, B.CanvasOchre)
  }
}
