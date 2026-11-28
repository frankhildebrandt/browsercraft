import { expect, test } from 'vitest'
import { heldBlockBox } from '../src/render/held-block'
import { Block } from '../src/world/block-ids'

test('full blocks are held as cubes while torches and flowers have no hand cube', () => {
  expect(heldBlockBox(Block.Stone)).toEqual([[0, 0, 0], [1, 1, 1]])
  expect(heldBlockBox(Block.Air)).toBeUndefined()
  expect(heldBlockBox(Block.Torch)).toBeUndefined()
})
