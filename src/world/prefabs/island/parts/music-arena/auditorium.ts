import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Clip the corners of the apron and carry the exposed masonry down to natural ground. */
export function arenaCourt(p: PrefabBuilder, trim: number) {
  for (let z = -13; z <= 14; z++) {
    const span = 14 - Math.max(0, -11 - z, z - 10)
    const footing = Math.min(-1, p.ground(-span, z), p.ground(0, z), p.ground(span, z))
    p.box(-span, footing, z, span, -1, z, B.SlateAshlar)
    p.box(-span, 0, z, span, 0, z, B.GardenPaving)
    p.box(-span, 1, z, span, 16, z, B.Air)
    for (const x of [-span, span]) p.cell(x, 0, z, B.BasaltEdging)
  }
  // The brass-edged aisle runs through the apron right up to the stage steps.
  p.box(-2, 0, -2, 2, 0, 14, B.Terrazzo)
  for (const side of [-1, 1]) {
    p.box(side * 3, 0, -2, side * 3, 0, 13, trim)
    for (const z of [-1, 3, 7, 11]) p.cell(side * 3, 0, z, B.QuartzLantern)
    const x = side * 5
    p.box(x, 1, 13, x, 2, 13, B.GraphiteClinker)
    p.cell(x, 3, 13, trim)
    p.cell(x, 4, 13, B.QuartzLantern)
  }
}

export function audienceBanks(p: PrefabBuilder, form: 'Dreistufig' | 'Fächerrang' | 'Logenrang', trim: number) {
  for (const side of [-1, 1]) {
    for (let tier = 0; tier < 3; tier++) {
      for (let file = 4; file <= 12; file++) {
        const x = side * file
        const front = 4 * tier - Number(form === 'Fächerrang' && file >= 9)
        p.box(x, 0, front, x, tier, front + 3, B.SlateAshlar)
        p.box(x, tier, front, x, tier, front + 3, B.CedarBoards)
        if (file === 4 && tier > 0) p.cell(x, tier, front, B.SlateAshlarStairs + p.rotation)
        const gap = file === 4 || file === 12 || (form === 'Logenrang' && (file === 8 || tier === 2 && file === 5))
        if (!gap) p.cell(x, tier + 1, front + 1, form === 'Logenrang' ? B.UpholsteredBench : B.WoodenSeat)
        if (tier === 2) p.cell(x, tier + 1, front + 3, B.CopperFence)
      }
      const z = tier * 4 + 1
      p.box(side * 13, 1, z, side * 13, tier + 1, z, B.GraphiteClinker)
      p.cell(side * 13, tier + 2, z, trim)
      p.cell(side * 13, tier + 3, z, B.CopperLantern)
    }
  }
}
