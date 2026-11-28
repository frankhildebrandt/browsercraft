import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { canopyPanel, roofRadius, type HidePanel } from './canopy'

interface Lodge {
  radius: number
  ridge: number
  panel: HidePanel
  smokeFlap: boolean
}

/** Lay a hide shell around a clear floor. Extend the ridge for the long council lodges. */
export function hideLodge(p: PrefabBuilder, { radius, ridge, panel, smokeFlap }: Lodge) {
  const wall = radius - 2
  for (let z = -radius - ridge; z <= radius + ridge; z++) {
    const end = Math.max(0, Math.abs(z) - ridge)
    for (let x = -radius; x <= radius; x++) {
      const ring = roofRadius(Math.abs(x), end, Math.round(radius * .5))
      if (ring > radius) continue
      if (ring <= wall) p.cell(x, 0, z, Block.CedarBoards)
      if (ring === wall && !(Math.abs(x) <= 1 && z > 0)) {
        const rib = Math.abs(x) === end || Math.abs(x) === wall && Math.abs(z) === ridge
        p.box(x, 1, z, x, 6, z, rib ? Block.CedarLog : Block.Rawhide)
      }
      canopyPanel(p, x, z, radius, ridge, ring, panel, smokeFlap)
    }
  }

  const peak = 5 + radius
  if (smokeFlap) {
    p.box(0, peak - 1, 0, 0, peak + 4, 0, Block.Air)
    for (const side of [-1, 1]) {
      p.box(side, peak + 1, 0, side, peak + (side > 0 ? 5 : 4), 0, Block.LarchFence)
    }
  } else {
    p.box(0, peak, -ridge, 0, peak + 2, -ridge, Block.LarchFence)
    if (ridge) p.box(0, peak, ridge, 0, peak + 2, ridge, Block.LarchFence)
  }

  const porch = ridge + radius + 1
  for (const x of [-2, 2]) {
    p.box(x, 1, porch, x, 4, porch, Block.CedarLog)
    p.cell(x, 3, porch, Block.HideFringe)
  }
  for (let z = ridge + wall; z <= porch; z++) {
    p.box(-2, 4, z, 2, 4, z, z === porch ? Block.HideFringe : panel.skin)
    p.box(-1, 0, z, 1, 0, z, Block.CedarBoards)
  }
  p.cell(-2, 1, -ridge, Block.WoodenSeat)
  p.cell(2, 1, -ridge, Block.CeramicJug)
  p.cell(0, 3, -ridge - wall, Block.PaperLantern)
}
