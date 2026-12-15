import { expect, test } from 'vitest'
import { columnVoxel, type ColumnVoxels } from '../src/world/column-voxels'
import { AREA, MIN_Y, SIZE, chunkOf } from '../src/world/grid'
import { meshColumn } from '../src/world/mesher'

test('implicit seabeds match explicit rock, sand and water at seams without mutating the sparse column', () => {
  const column: ColumnVoxels = {
    data: new Uint16Array(0), sections: new Map(), geology: { seed: 347, x: -SIZE, z: SIZE },
    oceanFloor: Int16Array.from({ length: AREA }, (_, i) => [0, -5, -35, -118, MIN_Y][i % 5]),
  }
  const layers = [-1, -2, -3, -8, chunkOf(MIN_Y)]
  const sections = new Map(layers.map(layer => [layer, Uint16Array.from({ length: AREA * SIZE }, (_, i) =>
    columnVoxel(column, i % SIZE, layer * SIZE + Math.floor(i / AREA), Math.floor(i / SIZE) % SIZE))]))
  const neighbors = [column, undefined, undefined, column]
  const actual = meshColumn(column, neighbors, -1, 1, 256, layers)
  const explicit = meshColumn({ ...column, sections }, neighbors, -1, 1, 256, layers)
  expect(actual.some(s => s.land && s.water)).toBe(true)
  expect(actual).toEqual(explicit)
  expect(column.sections.size).toBe(0)
})
