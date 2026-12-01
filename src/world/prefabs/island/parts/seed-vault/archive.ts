import { Slab } from '../../../../../blocks/families/architectural-block'
import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Line the underground seed press with shallow drawers, a drying ledge and clay sample jars. */
function seedRacks(p: PrefabBuilder, half: number, bays: number) {
  for (const side of [-1, 1]) {
    const x = side * (half - 1)
    for (let bay = 0; bay < bays; bay++) {
      const z = -2 - bay * 4
      p.box(x, 1, z - 2, x, 3, z, B.SeedDrawer)
      p.box(x, 4, z - 2, x, 4, z, B.RedwoodHalf + Slab.Lower)
      p.box(x, 1, z + 1, x, 4, z + 1, B.EbonyLog)
      p.cell(x - side, 4, z + 1, B.CopperLantern)
      p.cell(x - side, 1, z - 1, B.DiningTable)
      p.cell(x - side, 2, z - 1, bay % 2 ? B.CeramicJug : B.PotionBottles)
    }
  }
}

/** Suspend the salvaged hem between brass pins; the red cloth sags above the work surface. */
function hemHanging(p: PrefabBuilder) {
  p.box(-5, 1, -12, 5, 8, -12, B.LimestoneAshlar)
  for (const x of [-5, 5]) {
    p.box(x, 1, -12, x, 7, -12, B.WoodPaneling)
    p.cell(x, 6, -11, B.CopperLantern)
  }
  for (let x = -4; x <= 4; x++) {
    const hem = 3 + Math.floor(Math.abs(x) / 2)
    p.box(x, hem, -12, x, hem + 1, -12, B.PoppyHem)
    if (Math.abs(x) === 4) p.cell(x, hem + 2, -12, B.BrassPanel)
  }
}

/** Enclose the seed chest on five sides. The rotating spout bridges the single drawer opening. */
function sortingDesk(p: PrefabBuilder) {
  p.box(-3, 1, -11, 3, 1, -9, B.WoodPaneling)
  p.box(-2, 2, -11, 2, 2, -10, B.SlateAshlar)
  p.treasure(0, 1, -10, [{ id: B.PoppySeedPacket, count: 2 }])
  p.cell(0, 1, -9, B.SeedDrawer)
  p.cell(0, 2, -9, B.SeedCapsule + p.rotation)
  p.cell(-1, 2, -9, B.CeramicJug)
  p.cell(1, 2, -9, B.HemSieve)
  p.cell(2, 2, -9, B.PoppySeedPacket)
  p.cell(-2, 3, -10, B.MarketScale)
  p.cell(1, 3, -11, B.PoppySeedPacket)
  p.cell(2, 3, -11, B.CopperLantern)
  p.cell(3, 1, -8, B.WickerStool)
}

export function seedArchive(p: PrefabBuilder, wide: boolean) {
  const half = wide ? 9 : 7
  p.box(-half, -1, -13, half, 8, 1, B.TuffBricks)
  for (let x = 1 - half; x < half; x++) {
    const h = 8 - Math.max(0, Math.abs(x) - 3)
    p.box(x, 1, -12, x, h, 1, B.Air)
    p.box(x, 0, -12, x, 0, 1, Math.abs(x) === 2 ? B.CopperPanel : B.Terrazzo)
    p.box(x, h + 1, -12, x, h + 1, 1, B.Pumice)
    for (const z of [-11, -6, -1]) p.cell(x, h, z, B.OxidizedCopper)
  }
  for (const x of [-3, 3]) for (const z of [-6, -1]) {
    p.box(x, 6, z, x, 7, z, B.CopperBridgeHanger)
    p.cell(x, 5, z, B.HangingLantern)
  }
  seedRacks(p, half, wide ? 3 : 2)
  hemHanging(p)
  sortingDesk(p)
}
