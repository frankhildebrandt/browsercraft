import { expect, test } from 'vitest'
import { sightClear } from '../src/game/combat/sight'
import { Block } from '../src/world/block-ids'
import type { BlockReader, Vec3 } from '../src/world/grid'

/** A flat world of air with single blocks set into it. */
function world(cells: readonly (readonly [number, number, number, number])[]): BlockReader {
  const set = new Map(cells.map(([x, y, z, id]) => [`${x},${y},${z}`, id]))
  return (x, y, z) => set.get(`${x},${y},${z}`) ?? Block.Air
}

const eye: Vec3 = [.5, 1.6, .5]

test('nothing stands between two fighters on open ground', () => {
  expect(sightClear(world([]), eye, [20.5, 1.2, .5])).toBe(true)
  expect(sightClear(world([]), eye, eye)).toBe(true)
  expect(sightClear(world([]), eye, [.5, 40, .5])).toBe(true)
})

test('a wall hides what lies behind it, from both sides and along every axis', () => {
  const wall = world([[5, 1, 0, Block.Stone]])
  expect(sightClear(wall, eye, [10.5, 1.6, .5])).toBe(false)
  expect(sightClear(wall, [10.5, 1.6, .5], eye)).toBe(false)
  // Over the wall and past its side the view is open.
  expect(sightClear(wall, [.5, 2.6, .5], [10.5, 2.6, .5])).toBe(true)
  expect(sightClear(wall, [.5, 1.6, 1.5], [10.5, 1.6, 1.5])).toBe(true)
  expect(sightClear(world([[0, 5, 0, Block.Stone]]), eye, [.5, 9, .5])).toBe(false)
  expect(sightClear(world([[0, 1, -4, Block.Stone]]), eye, [.5, 1.6, -9.5])).toBe(false)
})

test('no thin wall is skipped on a diagonal line', () => {
  // A line from corner to corner passes exactly between cells; the wall across it still blocks.
  const wall = world(Array.from({ length: 9 }, (_, step) => [4, 1, step - 4, Block.Stone] as const))
  expect(sightClear(wall, [.5, 1.5, -3.5], [8.5, 1.5, 3.5])).toBe(false)
  expect(sightClear(wall, [.5, 1.5, -3.5], [3.5, 1.5, 3.5])).toBe(true)
})

test('plants, water and the canopy of a tree leave the view open, trunks do not', () => {
  for (const soft of [Block.Water, Block.Leaves, Block.PalmLeaves, Block.AshPoppy, Block.ShelfFungus]) {
    expect(sightClear(world([[5, 1, 0, soft]]), eye, [10.5, 1.6, .5]), String(soft)).toBe(true)
  }
  expect(sightClear(world([[5, 1, 0, Block.Log]]), eye, [10.5, 1.6, .5])).toBe(false)
  // A column that is not loaded reads as nothing and hides nothing.
  expect(sightClear(() => -1, eye, [10.5, 1.6, .5])).toBe(true)
})

test('the cells a line starts and ends in never block it', () => {
  // A fighter may stand in a doorway or on a slab that counts as solid.
  expect(sightClear(world([[0, 1, 0, Block.Stone]]), eye, [6.5, 1.6, .5])).toBe(true)
  expect(sightClear(world([[6, 1, 0, Block.Stone]]), eye, [6.5, 1.6, .5])).toBe(true)
  expect(sightClear(world([[6, 1, 0, Block.Stone], [3, 1, 0, Block.Stone]]), eye, [6.5, 1.6, .5])).toBe(false)
})
