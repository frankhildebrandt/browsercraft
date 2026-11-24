import { resonanceBowlId, resonancePitches, type ResonancePitch } from '../../../../../blocks/families/resonance-bowl'
import { resonanceSealId } from '../../../../../blocks/families/resonance-seal'
import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { roof } from '../roof'

const inlay = [Block.BlueCeramic, Block.CoralCeramic, Block.GreenCeramic]

interface Archive { silent: ResonancePitch; wall: number; trim: number; glass: number }

/** Enclose the archive and lay out the visible chord clue between the bowls and the seal. */
export function soundArchive(p: PrefabBuilder, { silent, wall, trim, glass }: Archive) {
  p.box(-4, 0, -3, 4, 0, 0, Block.VioletTuff)
  p.box(-4, 1, -3, 4, 4, 0, wall)
  p.box(-3, 1, -2, 3, 3, -1, Block.Air)
  p.box(-1, 1, 0, 1, 2, 0, Block.WindAshlar)
  p.box(-4, 3, 0, 4, 3, 0, trim)
  p.cell(0, 3, 0, Block.CarvedKeystone)
  for (const side of [-1, 1]) {
    p.box(side * 2, 2, 0, side * 3, 2, 0, glass + p.rotation % 2)
    p.cell(side * 4, 2, 1, Block.QuartzLantern)
  }
  p.place(roof, [0, 5, -2], { halfWidth: 4, halfLength: 1, slope: .58, surface: Block.SlateMosaic, gable: wall })
  p.cell(-2, 1, -2, Block.Bookcase)
  p.cell(2, 1, -2, Block.ChartPlinth)
  p.cell(-3, 2, -2, Block.QuartzLantern)
  p.treasure(0, 1, -2, [{ id: Item.Opal, count: 2 }, { id: Block.CompassMosaic, count: 3 }, { id: resonanceBowlId(silent), count: 1 }])
  p.cell(0, 1, 2, resonanceSealId(silent, p.rotation))
  p.box(-4, 0, 3, 4, 0, 4, Block.SlateMosaic)
  for (const pitch of resonancePitches) {
    const x = (pitch - 1) * 3
    p.cell(x, 0, 3, pitch === silent ? Block.BlueSlate : Block.IvoryTile)
    p.cell(x, 0, 4, inlay[pitch])
    p.cell(x, 0, 5, inlay[pitch])
    p.cell(x, 1, 5, resonanceBowlId(pitch))
  }
}
