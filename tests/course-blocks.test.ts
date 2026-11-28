import { expect, test } from 'vitest'
import { courses, planks } from '../src/blocks/definitions/architecture/course/course-forms'
import { Block } from '../src/world/block-ids'
import { architecturePlacement } from '../src/world/architecture-blocks'
import { blocks } from '../src/blocks/catalog'

test('layered courses stay inside their band and still cover the footprint', () => {
  for (const [y0, y1] of [[0, .25], [.5, .75], [0, .5], [0, 1]] as const) {
    const layers = courses(y0, y1)
    expect(layers.length).toBeGreaterThan(1)
    expect(Math.min(...layers.map(box => box[0][1]))).toBeCloseTo(y0)
    expect(Math.max(...layers.map(box => box[1][1]))).toBeCloseTo(y1)
    for (const [min, max] of layers) {
      expect(min[0]).toBeGreaterThanOrEqual(0)
      expect(max[0]).toBeLessThanOrEqual(1)
      expect(max[0] - min[0]).toBeGreaterThan(.6)
    }
  }
  const deck = planks(0, .25)
  expect(deck).toHaveLength(4)
  expect(deck.every(([min, max]) => max[1] - min[1] === .25 && max[0] - min[0] > .2)).toBe(true)
})

test('a quarter block places into the band under the cursor', () => {
  const id = Block.CedarShingleQuarter
  expect(blocks[id].stateCount).toBe(4)
  expect(blocks[id + 3].name).toBe(blocks[id].name)
  const read = () => Block.Air
  expect(architecturePlacement(id, 0, { cell: [0, 1, 0], face: [0, 1, 0], read })).toBe(id)
  expect(architecturePlacement(id, 0, { cell: [0, 1, 0], face: [0, -1, 0], read })).toBe(id + 3)
  expect(architecturePlacement(id, 0, { cell: [0, 1, 0], face: [1, 0, 0], height: .6, read })).toBe(id + 2)
})
