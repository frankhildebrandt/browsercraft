import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

export const lodgeSkins = {
  russet: { skin: Block.RussetHide, slope: Block.RussetHideRoof, toe: Block.RussetHideToe, heel: Block.RussetHideHeel },
  teal: { skin: Block.TealHide, slope: Block.TealHideRoof, toe: Block.TealHideToe, heel: Block.TealHideHeel },
  natural: { skin: Block.Rawhide, slope: Block.RawhideRoof, toe: Block.RawhideToe, heel: Block.RawhideHeel },
} as const
type HidePanel = typeof lodgeSkins[keyof typeof lodgeSkins]

const corners = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]] as const

/** Four long faces and four bevelled hips meet at integer heights along the roof edge. */
export function roofRadius(x: number, z: number, bevel: number) {
  return Math.max(x, z, x + z - bevel)
}

/** Select the panel whose raised corners join the slopes in the adjacent cells. */
function join(panel: HidePanel, heights: number[], y: number, rotation: number) {
  const high = heights.map(h => h > y)
  const count = high.filter(Boolean).length
  if (count === 1) return panel.toe + (high.indexOf(true) + 2 + rotation) % 4
  if (count === 3) return panel.heel + (high.indexOf(false) + rotation) % 4
  const edge = high.findIndex((raised, i) => raised && high[(i + 1) % 4])
  return panel.slope + (edge + 2 + rotation) % 4
}

/** Sample shared roof vertices so the laced skin flows around the hips and along a long ridge. */
export function canopyPanel(p: PrefabBuilder, x: number, z: number, radius: number, ridge: number,
  ring: number, panel: HidePanel, smokeFlap: boolean) {
  const heights = corners.map(([dx, dz]) => {
    const side = Math.max(0, Math.abs(x + dx) - .5)
    const end = Math.max(0, Math.abs(z + dz) - ridge - .5)
    return 1 + radius - roofRadius(side, end, Math.round(radius * .5))
  })
  const low = Math.min(...heights), high = Math.max(...heights)
  const neck = smokeFlap && Math.hypot(x, z) < 2.5 ? 2 : 0
  p.box(x, low - 1, z, x, low - 1 + neck, z, panel.skin)
  if (ring === radius) p.cell(x, 0, z, Block.HideFringe)
  if (neck) p.cell(x, low, z, Block.HideFringe)
  for (let y = low; y < high; y++) p.cell(x, y + neck, z, join(panel, heights, y, p.rotation))
}
