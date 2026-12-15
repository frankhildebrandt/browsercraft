import { terrainEdges } from 'slop3.js/terrain/edges'
import { SIZE } from './grid'
import { WATERLINE } from './ocean'

export { edgeHeight as overviewEdgeHeight, type TerrainEdges as OverviewEdges } from 'slop3.js/terrain/edges'

export const SUBMERGED_EDGE = WATERLINE - 5

/** Follow rendered section boundaries at the top of each surface block. */
export function overviewEdges(used: Int32Array, heights: Int16Array, side: number, step: number, rows = side) {
  return terrainEdges({ side, rows, step, heights, offsetY: 1 }, used, SIZE, SUBMERGED_EDGE)
}
