import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { domeCourse, domeRoof } from '../dome-roof'

/** Span the instrument drum with a copper meridian slit and an east door to the cloud mirror. */
export function observatoryRoof(p: PrefabBuilder, twin: boolean) {
  p.box(-5, 9, -7, 5, 9, 4, B.SlateAshlar)
  const radius = twin ? 4 : 5, cz = -3
  for (let z = -radius; z <= radius; z++) for (let x = -radius; x <= radius; x++) {
    const d = Math.hypot(x, z)
    if (d > radius || d <= radius - 1) continue
    p.box(x, 9, cz + z, x, 12, cz + z, B.TinPlate)
    p.cell(x, 11, cz + z, B.CopperWindow + (p.rotation + Number(Math.abs(x) > Math.abs(z))) % 2)
    p.cell(x, 12, cz + z, B.OxidizedCopper)
  }
  const rise = twin ? 4 : 6
  p.place(domeRoof, [0, 13, cz], { radius, rise, surface: B.TinPlate, rib: B.BrassPanel,
    weathering: { block: B.OxidizedCopper, sample: (x, z) => Math.abs(x) === Math.abs(z) || Math.hypot(x, z) > radius - .7 } })
  for (let z = -radius + 1; z <= -1; z++) {
    const [bottom, top] = domeCourse(radius, rise, 0, z)!
    p.box(0, 13 + bottom, cz + z, 0, 13 + top, cz + z, B.Air)
    p.cell(0, 13 + top, cz + z, B.CopperWindow + p.rotation % 2)
  }
  p.box(radius - 1, 10, -5, radius, 12, -3, B.Air)
  p.cell(-2, 10, -4, B.GraniteColumn)
  p.cell(-2, 11, -4, B.BrassPanel)
  p.box(-2, 12, -6, -2, 12, -4, B.TelescopeTube + p.rotation % 2)
  p.cell(-2, 12, -7, B.Sunlens)
  p.cell(-2, 10, -1, B.GraniteColumn)
  p.cell(-2, 11, -1, B.QuartzLantern)
  if (twin) {
    p.box(-5, 10, 1, -3, 12, 3, B.GraniteAshlar)
    p.cell(-4, 11, 3, B.CopperWindow + p.rotation % 2)
    p.place(domeRoof, [-4, 13, 2], { radius: 2, rise: 3, surface: B.BeatenCopper, rib: B.BrassPanel })
    p.cell(-4, 17, 2, B.CobaltVane)
  }
}
