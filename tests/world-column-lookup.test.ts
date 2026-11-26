import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { AREA, SIZE, UNKNOWN } from '../src/world/grid'
import { World } from '../src/world/world'

function load(world: World, block: number) {
  const column = world.request(0, 0)
  world.acceptData(0, 0, column.revision, new Uint16Array(AREA * SIZE).fill(block), null)
}

test('voxel reads never return an unloaded column, even right after reading it', () => {
  const world = new World('lookup', 'Kiesel')
  load(world, Block.Stone)
  expect(world.baseAt(3, 2, 3)).toBe(Block.Stone)
  world.remove(0, 0)
  expect(world.baseAt(3, 2, 3)).toBe(UNKNOWN)
  expect(world.voxelAt(3, 2, 3)).toBe(UNKNOWN)
  load(world, Block.Sand)
  expect(world.voxelAt(3, 2, 3)).toBe(Block.Sand)
})
