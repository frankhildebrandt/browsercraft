import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { sandstoneApproach } from '../entrance-steps'

/** Clip the corners of the instrument terrace and lay a graduated arc on its apron. */
export function dialCourt(p: PrefabBuilder, span: number) {
  const width = span + 2
  for (let z = -13; z <= 13; z++) {
    const end = width - Math.max(0, Math.abs(z) - 7)
    for (let x = -end; x <= end; x++) p.post(x, -1, z, B.SandstoneAshlar)
    p.box(-end, 0, z, end, 0, z, B.TravertineTile)
    p.box(-end, 1, z, end, 4, z, B.Air)
    for (const x of [-end, end]) p.cell(x, 0, z, B.SunstoneBrick)
    if (z <= 2 || z >= 12) continue
    for (let x = -end + 1; x < end; x++) {
      const radius = Math.hypot(x, z - 1)
      if (Math.abs(radius - span + 1) < .57) p.cell(x, 0, z, B.OxidizedCopper)
      if (Math.abs(radius - span + 3) < .5 && Math.abs(x) % 3 === 0) p.cell(x, 0, z, B.DockBrass)
    }
  }
  p.box(-1, 0, 9, 1, 0, 13, B.SandstoneAshlar)
  for (const x of [-3, 3]) {
    p.cell(x, 1, 11, B.CarvedKeystone)
    p.cell(x, 2, 11, B.CopperLantern)
  }
  sandstoneApproach(p, 13)
}

/** Support each concave scale on cross-piers, with alternating copper and ivory hour marks. */
export function readingWing(p: PrefabBuilder, side: number, span: number) {
  const scaleHeight = (d: number) => {
    const t = .95 * Math.max(0, d - 3) / (span - 3)
    return 3 + Math.round(10 * (1 - Math.sqrt(1 - t * t)))
  }
  for (let d = 3; d <= span; d++) {
    const x = side * d
    const height = scaleHeight(d)
    const foot = scaleHeight(d - 1) - 1
    const pier = d === span || (d - 3) % 4 === 0
    p.box(x, pier ? 1 : foot, 0, x, height, 2, B.SandstoneAshlar)
    if (pier) p.cell(x, 1, 2, B.OchreTile)
    p.cell(x, height - 1, 2, B.SandstoneCarving)
    p.cell(x, height, 2, d % 3 === 0 ? B.BrassPanel : B.GreenCeramic)
    p.cell(x, height, 1, d % 2 === 0 ? B.IvoryTile : B.CompassMosaic)
    p.cell(x, height, 0, B.OxidizedCopper)
    if (pier && height > 3) p.cell(x, height - 2, 2, B.StuccoRosette)
  }
  const end = side * span, height = scaleHeight(span)
  p.box(end, 2, 1, end, height - 2, 1, B.AmberAbbeyWindow + (p.rotation + 1) % 2)
  p.box(end, 1, -1, end, 3, -1, B.AmberClay)
  p.cell(end, 4, -1, B.CarvedKeystone)
  p.cell(end, height + 1, 1, B.QuartzLantern)
}
