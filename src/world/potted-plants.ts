import { blocks } from '../blocks/catalog'
import type { Box } from '../blocks/geometry'
import type { BlockReader } from './grid'

const shrub: Box = [[.16, 0, .16], [.84, .86, .84]]

/** Keep the plant in its logical cell while rooting its shape in the soil below. */
export function planterOffset(id: number, x: number, y: number, z: number, read: BlockReader) {
  if (!blocks[id]?.rootsOnPlanter) return 0
  return (blocks[read(x, y - 1, z)]?.plantingSurface ?? 1) - 1
}

export function pottedPlantShapes(id: number, offset: number): readonly Box[] {
  const { parts, box } = blocks[id]
  return (parts ?? [box ?? shrub]).map(([min, max]): Box => [
    [min[0], min[1] + offset, min[2]], [max[0], max[1] + offset, max[2]],
  ])
}
