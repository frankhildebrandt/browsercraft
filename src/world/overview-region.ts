import { SIZE } from './grid'

/** Keep panoramic culling granular while bounding object counts on the largest islands. */
export function overviewRegionSize(width: number, depth: number, subdivisions: number) {
  return Math.max(128, Math.ceil(Math.max(width, depth) / (subdivisions * SIZE)) * SIZE)
}
