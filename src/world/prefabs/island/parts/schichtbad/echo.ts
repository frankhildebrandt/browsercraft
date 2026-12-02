import { resonanceBowlId, resonancePitches, type ResonancePitch } from '../../../../../blocks/families/resonance-bowl'
import { resonanceSealId } from '../../../../../blocks/families/resonance-seal'
import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

const pigment = [B.BlueCeramic, B.CoralCeramic, B.GreenCeramic]

/** Two sounding recesses and a filled seam encode the chord in pitch, colour and relief. */
export function echoRooms(p: PrefabBuilder, silent: ResonancePitch) {
  for (const pitch of resonancePitches) {
    const x = (pitch - 1) * 3
    p.box(x - 1, 1, 7, x + 1, 3 + pitch, 7, B.BathQuartzite)
    p.cell(x, 2, 7, pigment[pitch])
    p.cell(x, 1, 8, B.BathQuartzite)
    if (pitch !== silent) {
      p.cell(x, 2, 8, resonanceBowlId(pitch))
      p.box(x, 3, 7, x, 3 + pitch, 7, B.QuartzPillar)
    }
    p.cell(x, 0, -2, pigment[pitch])
    p.cell(x, 1, -2, resonanceBowlId(pitch))
    p.box(x, 0, -1, x, 0, 0, pitch === silent ? B.BathQuartzite : B.MarbleFrieze)
    for (let mark = 0; mark <= pitch; mark++) p.cell(x, 0, 1 + mark, pigment[pitch])
  }
  p.cell(0, 1, -5, resonanceSealId(silent, p.rotation))
  for (const x of [-2, 2]) {
    p.cell(x, 2, -7, B.BronzeMedallion)
    p.cell(x, 1, -6, B.BathQuartzite)
    p.cell(x, 2, -6, B.CopperLantern)
  }
}
