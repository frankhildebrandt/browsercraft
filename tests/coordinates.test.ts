import { expect, test } from 'vitest'
import { chunkOf, localOf } from '../src/world/grid'

test.each([
  [-17, -2, 15], [-16, -1, 0], [-1, -1, 15], [0, 0, 0], [15, 0, 15], [16, 1, 0],
])('world coordinate %i maps to chunk %i, local %i', (position, chunk, local) => {
  expect([chunkOf(position), localOf(position)]).toEqual([chunk, local])
})
