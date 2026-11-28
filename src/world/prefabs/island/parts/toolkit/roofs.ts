import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

const coverings = {
  marble: [B.Marble, B.MarbleRoofPitch, B.MarbleRidge],
  thatch: [B.HayBale, B.ThatchPitch, B.ThatchRidge],
  tile: [B.ClayRoofTile, B.ClayRoof, B.TileRidge],
  slate: [B.SlateMosaic, B.SlateRoof, B.SlateRidge],
  cedar: [B.CedarBoards, B.CedarRoof, B.CedarRidge],
  fieldstone: [B.BlueSlate, B.FlagstonePitch, B.FlagstoneRidge],
  earth: [B.AmberClay, B.EarthPitch, B.EarthRidge],
  iron: [B.TinPlate, B.SheetPitch, B.SheetRidge],
  copper: [B.CopperPanel, B.CopperPitch, B.CopperRidge],
  patina: [B.OxidizedCopper, B.CopperRoof, B.PatinaRidge],
  hide: [B.RussetHide, B.RussetHideRoof, B.HideRidge],
  arcane: [B.MageRoofTile, B.ArcanePitch, B.ArcaneRidge],
  canvas: [B.CanvasOchre, B.OchreCanvasRoof, B.CanvasRidge],
} as const

/** Center a roof over the wall footprint, with a one-block eave on each side. */
export function houseRoof(p: PrefabBuilder, { halfWidth, halfLength, covering, form, slope = .7 }: {
  halfWidth: number; halfLength: number; covering: keyof typeof coverings
  form: 'gable' | 'shed' | 'parapet'; slope?: number
}) {
  const [surface, wedge, ridge] = coverings[covering]
  const w = halfWidth + 1, l = halfLength + 1
  if (form === 'parapet') {
    p.box(-w, 0, -l, w, 0, l, surface)
    for (const x of [-w, w]) {
      p.box(x, 1, -l, x, 1, l, surface)
      p.box(x, 2, -l, x, 2, l, ridge + (p.rotation + 1) % 4)
    }
    for (const z of [-l, l]) {
      p.box(-w + 1, 1, z, w - 1, 1, z, surface)
      p.box(-w + 1, 2, z, w - 1, 2, z, ridge + p.rotation)
    }
    return
  }
  const run = form === 'shed' ? 2 * w : w
  // Steeper eaves flatten towards the crown. Shared edge heights keep adjacent wedges flush.
  const height = (distance: number) => Math.round(Math.min(1, slope) * distance * (1 - .25 * distance / run))
  for (let x = -w; x <= w; x++) {
    const distance = form === 'shed' ? x + w : w - Math.abs(x)
    const y = 1 + height(distance)
    const cap = distance === run
    const pitched = !cap && height(distance + 1) > height(distance)
    const bearing = (p.rotation + (form === 'shed' || x < 0 ? 3 : 1)) % 4
    // The shell sits underneath the sloping or rounded top, including along the overhang.
    p.box(x, y - 1, -l, x, y - 1, l, surface)
    if (pitched || cap) p.box(x, y, -l, x, y, l, cap ? ridge + (p.rotation + 1) % 4 : wedge + bearing)
    if (Math.abs(x) <= halfWidth && y > 1) {
      for (const z of [-halfLength, halfLength]) p.box(x, 0, z, x, y - 2, z, p.palette.wood)
      if (form === 'shed' && x === halfWidth) p.box(x, 0, -halfLength, x, y - 2, halfLength, p.palette.wood)
    }
  }
}
