import { expect, test } from 'vitest'
import { raycast } from '../src/world/raycast'
import { Block } from '../src/world/blocks'
import { UNKNOWN } from '../src/world/grid'

test('a negative-coordinate hit resolves the entry face and placement cell', () => {
  expect(raycast([.5, 2.5, -.5], [-1, 0, 0], x => x === -2 ? Block.Stone : Block.Air)).toEqual({
    block: Block.Stone, cell: [-2, 2, -1], face: [1, 0, 0], adjacent: [-1, 2, -1], distance: 1.5, height: .5,
  })
})

test('corner crossings skip touched cells and choose a deterministic face', () => {
  const hit = raycast([.5, .5, .5], [1, 1, 0], (x, y) =>
    (x === 1 && y === 0) || (x === 1 && y === 1) ? Block.Stone : Block.Air)
  expect(hit).toMatchObject({ cell: [1, 1, 0], face: [-1, 0, 0], adjacent: [0, 1, 0] })
})

test('selection stops at unloaded cells and enforces its range', () => {
  expect(raycast([.5, .5, .5], [1, 0, 0], x => x === 1 ? UNKNOWN : x === 3 ? Block.Stone : Block.Air)).toBeNull()
  expect(raycast([.5, .5, .5], [1, 0, 0], x => x === 7 ? Block.Stone : Block.Air)).toBeNull()
})

test('a ray starting on a voxel plane returns its entry face', () => {
  const hit = raycast([0, 1.5, .5], [-1, 0, 0], x => x === -1 ? Block.Stone : Block.Air)
  expect(hit).toMatchObject({ cell: [-1, 1, 0], face: [1, 0, 0], adjacent: [0, 1, 0] })
})
