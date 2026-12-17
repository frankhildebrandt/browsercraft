import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { curvedRail } from './spans'

/** Bank broken strata around a barrel-vaulted loading gallery, leaving three valley-side windows. */
export function rockDepot(p: PrefabBuilder, wide: boolean) {
  for (let z = -16; z <= -1; z++) for (let x = -6; x <= 10; x++) {
    const d = Math.hypot((x - 2) / 9, (z + 7) / 9)
    if (d >= 1 || (x < -3 && z >= -10)) continue
    const top = Math.round(9 - d * d * 14 + Math.cos(x + z * .6))
    p.post(x, top, z, B.Granite)
    p.cell(x, top, z, top > 6 ? B.SnowyGranite : B.BlueSlate)
  }
  const width = wide ? 5 : 4
  for (let z = -14; z <= 0; z++) for (let x = -9; x <= width + 2; x++) {
    const edge = Math.max(0, -width - x, -11 - z, z + 1)
    const ground = p.ground(x, z)
    const face = Math.round(-1 - edge * edge * 1.3 + 1.6 * Math.sin(z * 1.5 + x * .6))
    if (face < ground) continue
    p.box(x, ground, z, x, face, z, B.Granite)
    p.cell(x, face, z, (x + 2 * z) % 3 === 0 ? B.Shale : B.BlueSlate)
    if (face - ground >= 7) p.cell(x, face - 4, z, B.Shale)
  }
  for (let z = -10; z < 0; z++) {
    for (let x = -width; x <= width; x++) {
      const roof = 5 - Math.max(0, Math.abs(x) - 2)
      p.box(x, -2, z, x, -1, z, B.Granite)
      p.cell(x, 0, z, B.SlateAshlar)
      p.box(x, 1, z, x, roof, z, B.Air)
      p.cell(x, roof + 1, z, z === -1 || z % 4 === -2 ? B.LimestoneAshlar : B.GraniteAshlar)
    }
    p.box(width, 1, z, width, 4, z, B.GraniteAshlar)
    if (z === -1 || z % 3 === -1) p.box(-width, 1, z, -width, 4, z, B.LimestoneAshlar)
    else p.cell(-width, 1, z, B.IronFence)
    p.cell(0, 1, z, B.MineTrack + p.rotation % 2)
  }
  p.box(-width, 1, -10, width, 5, -10, B.GraniteAshlar)
  p.box(1, 1, -4, 1, 1, -3, B.MineTrack + p.rotation % 2)
  curvedRail(p, 0, 1, -2)
  p.cell(0, 1, -2, B.DepotTurnout + p.rotation)
  curvedRail(p, 1, 1, -5)
  p.box(2, 1, -8, 2, 1, -6, B.MineTrack + p.rotation % 2)
  for (const x of [0, 2]) p.cell(x, 1, -9, B.LarchFence)
  p.cell(0, 1, -7, B.DepotCart)
  p.cell(-1, 1, -4, B.DepotPoints + p.rotation)
  for (const z of [-3, -7]) {
    p.cell(width - 1, 1, z, B.FreightCrate)
    p.cell(width - 1, 2, z, z === -3 ? B.RopeCoil : B.CeramicJug)
    p.cell(-width + 1, 4, z, B.HempBridgeHanger)
    p.cell(-width + 1, 3, z, B.CopperLantern)
  }
  p.cell(-width + 1, 1, -9, B.Bench)
  p.cell(-width + 2, 1, -9, B.RopeCoil)
  p.cell(0, 3, -10, B.BronzeMedallion)
  p.workspot('stock', -2, -5, [-1, -4], 1)
}
