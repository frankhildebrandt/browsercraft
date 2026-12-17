import { Slab } from '../../../../architecture-blocks'
import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** The cloth at the head of the common table stays bare until Nela's covered bowl is brought from the kitchen. */
export function pilgrimsTable(p: PrefabBuilder) {
  p.box(-4, 1, 0, 3, 1, 1, B.DiningTable)
  for (const x of [-4, -2, 0, 2]) {
    p.cell(x, 1, -1, B.WoodenSeat)
    p.cell(x, 1, 2, B.WoodenSeat)
    p.cell(x, 2, 1, B.PlaceSetting)
    p.cell(x, 2, 0, x === -2 ? B.CeramicJug : B.PlaceSetting)
  }
  p.cell(3, 1, 0, B.RoyalBrocade)
  p.cell(3, 2, 1, B.GuestWick + (p.rotation + 2) % 4)
  p.cell(4, 1, 0, B.UpholsteredBench)
  p.cell(0, 5, 0, B.HangingLantern)
  p.cell(-5, 5, 0, B.HangingLantern)
  p.workspot('stock', -4, -2, [-4, 0], 1)
}

export function passKitchen(p: PrefabBuilder) {
  p.box(-6, 1, -4, -6, 5, 4, B.WoodPaneling)
  p.box(-6, 1, 2, -6, 3, 3, B.Air)
  p.box(-6, 3, -2, -6, 4, 0, B.Air)
  p.box(-12, 1, -4, -8, 1, -3, B.GraniteAshlar)
  p.cell(-9, 1, -2, B.Furnace)
  p.cell(-9, 2, -3, B.CeramicJug)
  p.box(-12, 3, -3, -10, 3, -3, B.LarchHalf + Slab.Upper)
  p.box(-12, 4, -3, -11, 4, -3, B.PlaceSetting)
  p.cell(-10, 4, -3, B.PotionBottles)
  p.cell(-12, 1, 2, B.FreightCrate)
  p.cell(-12, 2, 2, B.CeramicJug)
  p.cell(-10, 5, 0, B.HangingLantern)
  p.treasure(-10, 1, -2, [{ id: B.PilgrimBowl, count: 1 }])
  p.workspot('stoke', -9, 0, [-9, -2], 1)
}

/** The small oratory has a recessed amber window, paired dark posts and an open bench aisle. */
export function prayerRoom(p: PrefabBuilder) {
  p.box(6, 1, -4, 6, 5, 4, B.LimestoneAshlar)
  p.box(6, 1, 1, 6, 3, 3, B.Air)
  p.cell(6, 4, 2, B.CarvedKeystone)
  for (const z of [-2, 2]) {
    p.box(12, 1, z, 12, 5, z, B.EbonyLog)
    p.cell(12, 3, z - Math.sign(z), B.CopperLantern)
    p.box(9, 1, z, 9, 1, z - Math.sign(z), B.UpholsteredBench)
  }
  p.cell(11, 1, 0, B.CrownAshlar)
  p.cell(11, 2, 0, B.BronzeMedallion)
  p.box(8, 0, -1, 12, 0, 1, B.MapleParquet)
}
