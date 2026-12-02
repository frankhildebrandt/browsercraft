import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { houseRoof } from '../toolkit/roofs'

/** Crown the prayer end with either a steep transverse gable or an open lantern tower. */
export function prayerRoof(p: PrefabBuilder, tower: boolean) {
  if (!tower) {
    p.box(4, 7, 0, 12, 9, 5, B.LimestoneAshlar)
    p.box(6, 7, 5, 10, 8, 5, B.PilgrimWindow + p.rotation % 2)
    p.place(houseRoof, [8, 10, 2], { halfWidth: 4, halfLength: 4, covering: 'tile', form: 'gable', slope: 1 })
    p.cell(8, 12, 6, B.BronzeMedallion)
    return
  }
  p.box(5, 12, -3, 11, 12, 3, B.SlateAshlarHalf)
  p.box(6, 7, -2, 10, 12, 2, B.LimestoneAshlar)
  for (const x of [6, 10]) for (const z of [-2, 2]) p.box(x, 13, z, x, 15, z, B.LarchLog)
  p.box(6, 16, -2, 10, 16, 2, B.LarchBoards)
  p.cell(8, 15, 0, B.MourningBell)
  for (let r = 3; r >= 0; r--) {
    const y = 20 - r
    p.box(8 - r, y, -r, 8 + r, y, r, B.OxidizedCopper)
    for (let x = -r; x <= r; x++) for (const side of [-1, 1]) {
      p.cell(8 + x, y + 1, side * r, B.CopperRoof + (p.rotation + (side < 0 ? 0 : 2)) % 4)
    }
  }
  p.cell(8, 21, 0, B.MemorialFinial)
}
