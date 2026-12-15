import { expect, test, vi } from 'vitest'
import { lightFieldReader } from '../src/render/light-field-request'
import { Block } from '../src/world/block-ids'
import * as grid from '../src/world/grid'
import { oceanBlock } from '../src/world/ocean'

const column = {
  data: new Uint16Array(grid.AREA * 2).fill(Block.Sand),
  flow: new Map([[grid.columnIndex(0, 1, 0), Block.Water]]),
  sections: new Map<number, Uint16Array<ArrayBuffer>>(),
}

test('a window inside an island checks its bounds once and retains flow and missing columns', () => {
  const bounds = vi.spyOn(grid, 'inBounds')
  try {
    const read = lightFieldReader(new Map([['0,0', column]]), [-8, 0, -8], 32, 96, 64, 16)
    const checks = bounds.mock.calls.length
    expect(checks).toBeGreaterThan(0)
    expect(read(0, 1, 0)).toBe(Block.Water)
    expect(read(1, 1, 0)).toBe(Block.Sand)
    expect(read(-1, 0, 0)).toBe(grid.UNKNOWN)
    expect(read(16, 0, 0)).toBe(grid.UNKNOWN)
    expect(bounds).toHaveBeenCalledTimes(checks)
  } finally {
    bounds.mockRestore()
  }
})

test('windows across the world limits still distinguish the ocean from missing columns', () => {
  const limits = [[-49, 1, 0], [48, 1, 0], [0, 1, -33], [0, 1, 32],
    [0, grid.MIN_Y - 1, 0], [0, grid.HEIGHT, 0]]
  for (const [x, y, z] of limits) {
    const origin: grid.Vec3 = [x - 8, y - 2, z - 8]
    const read = lightFieldReader(new Map(), origin, 16, 96, 64, 4)
    expect(read(x, y, z)).toBe(oceanBlock(y))
    expect(read(x - Math.sign(x), y - Math.sign(y), z - Math.sign(z))).toBe(grid.UNKNOWN)
  }
})

test('unbounded callers still obtain ocean values outside the world', () => {
  const read = lightFieldReader(new Map(), [0, 0, 0], 16, 96, 64)
  expect(read(0, grid.HEIGHT, 0)).toBe(Block.Base)
  expect(read(50, 1, 0)).toBe(Block.Water)
})
