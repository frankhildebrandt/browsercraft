import { Slab } from '../../../../../blocks/families/architectural-block'
import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Hollow the barrel vault, then pick out its transverse ribs and raised side galleries. */
export function mirrorChamber(p: PrefabBuilder, half: number) {
  p.box(-half, -2, -15, half, 11, 1, B.LimestoneAshlar)
  for (let x = 1 - half; x < half; x++) {
    const h = Math.round(5 + 5 * Math.sqrt(1 - (x / half) ** 2))
    p.box(x, 1, -14, x, h, 0, B.Air)
    p.box(x, 0, -14, x, 0, 0, B.TravertineTile)
    p.box(x, h + 1, -14, x, h + 1, 0, B.Marble)
    for (const z of [-13, -7, -1]) p.cell(x, h, z, B.MarbleFrieze)
  }
  for (const side of [-1, 1]) {
    for (const z of [-13, -7, -1]) {
      const x = side * (half - 1)
      p.box(x, 1, z, x, 6, z, B.QuartzPillar)
      p.cell(x, 3, z, B.BrassPanel)
      p.cell(x - side, 4, z, B.CopperLantern)
    }
    p.box(side * 4, 0, -13, side * 4, 0, 0, B.JadeInlay)
    p.box(side * half, 2, -14, side * half, 2, 0, B.BasinMosaic)
  }
  p.box(-1, 10, -5, 1, 13, -3, B.Air)
  p.box(-2, 1, 1, 2, 6, 1, B.Air)
  wallMirror(p)
  floodRecord(p, 1 - half)
  samplingDesk(p, half)
}

/** A hammered silver disc faces the water. Its five central inlays face the pivot. */
function wallMirror(p: PrefabBuilder) {
  for (let y = 2; y <= 9; y++) for (let x = -5; x <= 5; x++) {
    const r = Math.hypot(x, y - 5.5)
    if (r > 4.65) continue
    const metal = r > 3.65 ? B.OxidizedCopper : r > 2.75 ? B.BrassPanel : B.TinPlate
    p.cell(x, y, -14, metal)
  }
  for (const x of [-5, 5]) p.cell(x, 5, -14, B.SaltLantern)
}

/** Three stepped shelves keep witness jugs at the recorded high-water marks. */
function floodRecord(p: PrefabBuilder, x: number) {
  for (const [i, z] of [-6, -4, -2].entries()) {
    const shelf = i + 2
    p.box(x - 1, 1, z, x - 1, shelf + 1, z, B.OxidizedCopper)
    p.cell(x - 1, shelf + 2, z, B.SilverRelief)
    p.cell(x, shelf, z, B.MarbleHalf + Slab.Upper)
    p.cell(x, shelf + 1, z, B.CeramicJug)
  }
}

/** Cups, sample bottles and the emergency share of water jars occupy the dry side aisles. */
function samplingDesk(p: PrefabBuilder, half: number) {
  const x = 2 - half
  for (const z of [-10, -9, -8]) {
    p.cell(x, 1, z, B.DiningTable)
    p.cell(x, 2, z, z === -9 ? B.PotionBottles : B.CeramicJug)
  }
  p.cell(x + 1, 1, -9, B.WickerStool)
  p.treasure(-x, 1, -10, [{ id: B.CeramicJug, count: 3 }, { id: Item.SilverIngot, count: 2 }])
  p.cell(-x, 1, -11, B.FreightCrate)
  p.cell(-x, 2, -11, B.RopeCoil)
  p.cell(-x, 1, -4, B.UpholsteredBench)
  p.workspot('stock', x + 1, -8, [x, -8], 1)
}
