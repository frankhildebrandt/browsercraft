import { surfaceMap } from 'slop3.js/terrain/surface-map'
import { MIN_Y } from './grid'

export type { SurfaceMap as TerrainAppearance } from 'slop3.js/terrain/surface-map'

/** Keep color and height at the same spacing, at most once per four blocks on each axis. */
export function terrainAppearance(side: number, step: number, heights: Int16Array,
  paint: (sample: number, colors: Uint8Array, offset: number) => void, rows = side) {
  return surfaceMap({ side, rows, step, heights, offsetY: 1 }, { base: MIN_Y, stride: Math.max(1, 4 / step), paint })
}
