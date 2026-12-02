import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { houseRoof } from '../toolkit/roofs'

/** Recess the small glazing two courses behind a broad, lime-lined exterior reveal. */
function funnelWindow(p: PrefabBuilder) {
  p.box(-2, 0, 0, 2, 3, 0, B.Air)
  p.box(-1, 0, -1, 1, 2, -1, B.Air)
  p.cell(0, 1, -2, B.BirchWindow + p.rotation % 2)
  p.box(-2, 0, 0, 2, 0, 0, B.LimestoneHalf)
  p.box(-2, 3, 0, 2, 3, 0, B.LimestoneHalf + 1)
}

/** Open the full depth of the cart gate and ring its curve with scratched stone voussoirs. */
function cartGate(p: PrefabBuilder) {
  for (let x = -3; x <= 3; x++) {
    const arc = 3 + Math.round(Math.sqrt(9 - x * x))
    p.box(x + 2, 1, 5, x + 2, arc, 7, B.Air)
    p.cell(x + 2, arc + 1, 7, x === 0 ? B.CarvedKeystone : B.SgraffitoBraid)
  }
  for (const x of [-2, 6]) p.box(x, 1, 7, x, 4, 7, B.LimestoneAshlar)
}

export function paintedHouse(p: PrefabBuilder, oriel: boolean) {
  p.box(-9, 1, -4, 9, 9, 7, B.Limewash)
  p.box(-7, 1, -3, 7, 8, 4, B.Air)
  p.box(-9, 9, -4, 9, 9, 7, B.SgraffitoBraid)
  for (const x of [-9, 9]) for (const z of [-4, 7]) {
    for (let y = 1; y <= 8; y += 2) p.box(x - Number(x > 0), y, z, x + Number(x < 0), y, z, B.SgraffitoBraid)
  }
  p.place(funnelWindow, [-5, 5, 7], undefined)
  for (const side of [-1, 1]) {
    p.box(side * 7, 1, -2, side * 9, 8, 3, B.Limewash)
    p.place(funnelWindow, [side * 9, 3, 1], undefined, side > 0 ? 3 : 1)
  }
  cartGate(p)
  for (const x of [-1, 5]) {
    p.box(x, 1, 5, x, 3, 5, B.WoodPaneling)
    p.cell(x, 3, 6, B.CopperLantern)
  }
  p.box(0, 1, -4, 4, 5, -4, B.Air)
  p.place(houseRoof, [0, 10, 2], { halfWidth: 9, halfLength: 6, covering: 'slate', form: 'gable', slope: .68 })
  for (let x = -8; x <= 8; x++) {
    const d = 10 - Math.abs(x), rise = Math.round(.68 * d * (1 - .025 * d))
    p.box(x, 10, 7, x, 9 + rise, 8, B.Limewash)
  }
  p.box(-1, 11, 8, 1, 11, 8, B.SgraffitoBraid)
  p.cell(0, 12, 8, B.BronzeMedallion)
  for (const x of [-3, 3]) p.cell(x, 11, 8, B.BirchWindow + p.rotation % 2)
  p.box(-5, 8, -1, -4, 15, 0, B.LimestoneAshlar)
  p.box(-5, 16, -1, -4, 16, 0, B.SlateAshlarHalf)
  if (oriel) {
    for (const x of [6, 8]) p.cell(x, 3, 8, B.CarvedKeystone)
    p.box(6, 4, 8, 8, 7, 8, B.Limewash)
    p.box(6, 4, 8, 8, 4, 9, B.SgraffitoBraid)
    p.box(6, 5, 5, 7, 6, 8, B.Air)
    p.box(6, 5, 9, 8, 6, 9, B.BirchWindow + p.rotation % 2)
    p.place(houseRoof, [7, 7, 8], { halfWidth: 1, halfLength: 1, form: 'gable', covering: 'patina' })
  } else {
    p.box(7, 5, 7, 8, 6, 7, B.BirchWindow + p.rotation % 2)
    p.box(7, 4, 8, 8, 4, 8, B.LimestoneHalf + 1)
  }
}
