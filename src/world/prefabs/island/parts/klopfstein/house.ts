import { Slab } from '../../../../architecture-blocks'
import { Block as B, Item } from '../../../../block-ids'
import { regionalBlockIds } from '../../../../regional-block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { houseRoof } from '../toolkit/roofs'

/** Limewashed workshop with deep window reveals, broken-line sgraffito and an off-centre stone chimney. */
export function millHouse(p: PrefabBuilder, twins: boolean) {
  p.box(-10, 1, -10, 10, 12, 0, B.Air)
  p.box(-10, -3, -10, 10, 0, 0, B.GraniteAshlar)
  p.box(-10, 1, -10, 10, 1, 0, B.LarchParquet)
  for (let x = -10; x <= 10; x++) p.post(x, -3, -10, B.Granite)
  for (const x of [-10, 10]) for (let z = -9; z <= 0; z++) p.post(x, -3, z, B.Granite)
  for (const z of [-10, 0]) {
    p.box(-10, 2, z, 10, 8, z, B.Chalk)
    p.box(-10, 2, z, 10, 2, z, B.SlateAshlar)
    p.box(-10, 7, z, 10, 7, z, regionalBlockIds.alpen)
    for (const x of [-7, -3, 3, 7]) {
      p.box(x, 4, z, x + 1, 5, z, B.OakWindow + p.rotation % 2)
      p.box(x - 1, 3, z, x + 2, 3, z, B.LimestoneAshlar)
      p.cell(x, 6, z, B.PlasterMolding)
    }
  }
  for (const x of [-10, 10]) {
    p.box(x, 2, -10, x, 8, 0, B.Chalk)
    for (const z of [-8, -5, -2]) p.box(x, 4, z, x, 5, z, B.OakWindow + (p.rotation + 1) % 2)
    for (const z of [-10, 0]) p.box(x, 2, z, x, 8, z, B.GraniteAshlar)
  }
  p.box(-2, 2, 0, 2, 5, 0, B.Air)
  p.box(-1, 6, 0, 1, 6, 0, B.Air)
  p.cell(0, 7, 0, B.CarvedKeystone)
  p.place(houseRoof, [0, 9, -5], { halfWidth: 5, halfLength: 10, form: 'gable', covering: twins ? 'fieldstone' : 'tile' }, 1)
  p.box(6, 7, -7, 7, 14, -6, B.GraniteAshlar)
  p.box(6, 15, -7, 7, 15, -6, B.BlueSlate)
}

/** Lead each axle through the wall to its own tool, stock chest and workbench. */
export function millingRooms(p: PrefabBuilder) {
  for (const x of [-5, 5]) {
    p.box(x, 2, -3, x, 2, 4, B.TarredTimber)
    p.box(x - 1, 2, -4, x + 1, 2, -2, x < 0 ? B.StoneHalf : B.LarchHalf)
    p.cell(x, 2, -3, (x < 0 ? B.MillRunner : B.BarleyStamp) + p.rotation % 2)
    for (const post of [x - 2, x + 2]) p.box(post, 2, -3, post, 6, -3, B.LarchLog)
    p.box(x - 2, 6, -3, x + 2, 6, -3, B.TarredTimber)
    p.box(x - 1, 4, -9, x + 1, 4, -9, B.LarchHalf + Slab.Upper)
    p.box(x - 1, 6, -9, x + 1, 6, -9, B.LarchHalf)
    p.cell(x, 5, -9, x < 0 ? B.CeramicJug : B.BarleyMeasure)
    p.cell(x + 1, 5, -9, x < 0 ? B.WindgrainLoaf : B.RopeCoil)
    p.box(x, 8, -5, x, 8, -3, B.LarchLog)
    p.cell(x, 7, -3, B.LarchLog)
    p.cell(x, 7, -5, B.HangingLantern)
  }
  p.box(-1, 7, -10, 1, 7, 0, B.LarchLog)
  p.cell(0, 6, -6, B.HangingLantern)
  p.box(8, 2, -6, 8, 2, -4, B.WoodPaneling)
  p.cell(8, 3, -6, B.BarleyMeasure)
  p.cell(8, 3, -5, B.CeramicJug)
  p.cell(8, 3, -4, B.RopeCoil)
  p.treasure(0, 2, -8, [{ id: Item.Windgrain, count: 6 }, { id: Item.GreyBarley, count: 6 }])
  p.cell(-1, 2, -8, B.HayBale)
  p.cell(1, 2, -8, B.FreightCrate)
  for (const x of [-8, -7, -6]) p.cell(x, 2, -8, B.DiningTable)
  p.cell(-8, 3, -8, B.CeramicJug)
  p.cell(-7, 3, -8, B.WindgrainLoaf)
  p.cell(-7, 2, -7, B.WickerStool)
  p.box(7, 2, -9, 8, 2, -9, B.FreightCrate)
  p.cell(8, 3, -9, B.BarleyMeasure)
  p.workspot('sweep', 0, -6, [0, -7], 2)
}
