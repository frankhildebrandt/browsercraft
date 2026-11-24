import { shadePanels, shadeReelId, type ShadeWidth } from '../../../../../blocks/families/shade-reel'
import { stationCanvas, type CanvasColor } from '../../../../../blocks/families/station-canvas'
import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { roof } from '../roof'

interface Archive { span: ShadeWidth; canvas: CanvasColor; wall: number; trim: number; window: number }

/** Enclose a collection room, then attach retractable shade to its three-wide doorway. */
export function textileArchive(p: PrefabBuilder, { span, canvas, wall, trim, window }: Archive) {
  p.box(-3, 0, -3, 3, 0, 0, Block.TravertineTile)
  p.box(-3, 1, -3, 3, 4, 0, wall)
  p.box(-2, 1, -2, 2, 3, -1, Block.Air)
  p.box(-1, 1, 0, 1, 2, 0, Block.Air)
  const edge = (span + 1) / 2
  for (const side of [-1, 1]) {
    p.cell(side * 2, 2, 0, window + p.rotation % 2)
    p.box(side * edge, 1, 2, side * edge, 4, 2, Block.CopperPanel)
    p.cell(side * edge, 3, 1, Block.CopperLantern)
  }
  p.box(-2, 3, 0, 2, 3, 0, trim)
  p.cell(0, 3, 0, Block.CarvedKeystone)
  p.place(roof, [0, 5, -2], { halfWidth: 3, halfLength: 1, slope: .56, surface: trim, gable: wall })
  p.cell(-2, 1, -2, Block.Bookcase)
  p.cell(2, 1, -2, Block.ChartPlinth)
  p.cell(-2, 2, -1, Block.PaperLantern)
  p.treasure(0, 1, -2, [{ id: stationCanvas[canvas].awning, count: 4 }, { id: Item.CopperIngot, count: 2 },
    { id: Block.DelftTile, count: 3 }])

  const turn = (p.rotation + 2) % 4
  for (const { offset: [x, y, z], block } of shadePanels(span, canvas, 2)) {
    p.cell(x, y + 1, z + 3, block + (block === stationCanvas[canvas].curtain ? p.rotation % 2 : 0))
  }
  p.cell(0, 1, 3, shadeReelId(span, canvas, turn))
}
