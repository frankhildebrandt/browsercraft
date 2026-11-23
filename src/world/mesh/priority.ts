import { Block } from '../block-ids'
import { AREA, SIZE, chunkOf } from '../grid'
import { WATERLINE } from '../ocean'
import { visibleSections } from './neighborhood'
import type { MeshColumn, NeighborData } from './neighborhood'

const CAMERA_BAND = 2

export const nearMeshHeight = (section: number, y: number) => Math.abs(section - chunkOf(y)) <= CAMERA_BAND

/** Use the lowest exposed terrain in the column and its immediate edges to retain steep faces. */
function exteriorFloor(data: MeshColumn, neighbors: NeighborData) {
  let floor = Infinity
  const scan = (source: MeshColumn, start: number, stride: number, count: number) => {
    const dense = source instanceof Uint16Array ? source : source.data
    for (let i = 0; i < count && floor > WATERLINE; i++) {
      let y = dense.length / AREA - 1
      const cell = start + i * stride
      while (y > WATERLINE && dense[cell + y * AREA] === Block.Air) y--
      floor = Math.min(floor, Math.max(WATERLINE, y))
    }
  }
  scan(data, 0, 1, AREA)
  for (const [index, start, stride] of [[0, SIZE - 1, SIZE], [1, 0, SIZE], [2, SIZE * (SIZE - 1), 1], [3, 0, 1]]) {
    const neighbor = neighbors[index]
    if (neighbor) scan(neighbor, start, stride, SIZE)
  }
  return chunkOf(floor) - 1
}

/** Mesh the skyline, coast and the camera's own height band before deeper sections. */
export function meshLayers(data: MeshColumn, neighbors: NeighborData, y: number) {
  const floor = exteriorFloor(data, neighbors)
  const surface: number[] = [], depth: number[] = []
  const sections = [...visibleSections(data, neighbors)].reverse()
  for (const cy of sections) (cy >= floor || nearMeshHeight(cy, y) ? surface : depth).push(cy)
  return { surface, depth }
}
