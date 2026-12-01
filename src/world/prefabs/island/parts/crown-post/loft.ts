import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { postSign } from './gable'

/** Enclose the sorting loft with amber light, copper eaves and a folded envelope facing the trail. */
export function sortingLoft(p: PrefabBuilder, half: number) {
  const center = 5 - half, left = center - half
  for (let x = left - 1; x <= 6; x++) {
    const edge = Math.abs(x - center)
    const roof = 5 + Math.floor((half + 1 - edge) * .72)
    p.box(x, roof, 2, x, roof, 14, B.OxidizedCopper)
    const cap = edge ? B.CopperRoof + (p.rotation + (x < center ? 3 : 1)) % 4 : B.CopperRidge + (p.rotation + 1) % 4
    p.box(x, roof + 1, 2, x, roof + 1, 14, cap)
    if (edge > half) continue
    for (const z of [3, 13]) p.box(x, 1, z, x, roof - 1, z, B.CanvasLinen)
    p.box(x, 0, 3, x, 0, 13, B.BirchParquet)
    p.cell(x, 0, 13, B.RedwoodBoards)
    p.cell(x, 1, 13, B.PaintedCedar)
    const crease = 2 + Math.floor(edge * .55)
    p.cell(x, crease, 13, B.CedarBoards)
    p.cell(x, crease + 1, 13, B.CanvasOchre)
    if (edge < 2) p.cell(x, 2, 13, B.RussetHide)
  }
  postSign(p, center, half)
  for (const x of [center - 2, center + 2]) {
    const y = 5 + Math.floor((half - 1) * .72)
    p.box(x, y, 6, x, y + 1, 7, B.Air)
    p.box(x, y, 6, x, y, 7, B.RoofSkylight)
  }
  for (const x of [left, 5]) {
    p.box(x, 1, 3, x, 1, 13, B.RootWicker)
    p.box(x, 2, 3, x, 4, 13, B.RootAmberGlass + (p.rotation + 1) % 2)
    for (const z of [3, 6, 10, 13]) {
      p.box(x, 1, z, x, 5, z, B.RedwoodLog)
      const reach = Math.min(7, Math.abs(x))
      for (let rib = 0; rib < reach; rib++) {
        const joint = x - Math.sign(x) * rib
        p.box(joint, -1 - rib, z, joint, -rib, z, B.RedwoodLog)
      }
    }
    p.box(x, 4, 2, x, 4, 14, B.PaintedCedar)
  }
  p.box(3, 1, 3, 4, 4, 3, B.Air)
  p.box(3, 5, 3, 4, 5, 3, B.BrassPanel)
  p.cell(2, 4, 3, B.PaperLantern)
  p.box(left + 1, 2, 3, 0, 4, 3, B.RootGreenGlass + p.rotation % 2)
  sortingRoom(p, left)
}

/** Arrange dispatch racks opposite the weighing desk, with a clear aisle to the travelling letter. */
function sortingRoom(p: PrefabBuilder, left: number) {
  p.box(1, 1, 6, 2, 1, 11, B.BlueCarpet)
  for (const x of [left + 1, 4]) {
    p.box(x, 2, 13, x, 4, 13, B.RootAmberGlass + p.rotation % 2)
  }
  for (const z of [5, 7, 9]) {
    p.cell(left + 1, 1, z, B.ScrollCase)
    p.cell(left + 1, 2, z, B.ScrollCase)
    p.cell(left + 1, 3, z, z === 7 ? B.CopperLantern : B.RopeCoil)
  }
  p.box(4, 1, 8, 4, 1, 11, B.RedwoodBoards)
  p.cell(4, 2, 8, B.PotionBottles)
  p.cell(4, 2, 10, B.MarketScale)
  p.cell(4, 2, 11, B.PaperLantern)
  p.cell(3, 1, 10, B.WickerStool)
  for (const z of [5, 11]) {
    p.box(left + 1, 5, z, 4, 5, z, B.RedwoodBoards)
    p.cell(0, 4, z, B.HangingLantern)
  }
}
