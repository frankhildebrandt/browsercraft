import { expect, test } from 'vitest'
import { safeStand, standHeight } from '../src/game/npcs/npc-ground'
import { Block } from '../src/world/block-ids'
import type { BlockReader } from '../src/world/grid'
import { UNKNOWN } from '../src/world/grid'

/** A stone plain whose top surface is at y = 10, with single cells overridden. */
function plain(cells: Record<string, number> = {}): BlockReader {
  return (x, y, z) => cells[`${x},${y},${z}`] ?? (y < 10 ? Block.Stone : Block.Air)
}

test('a walker stands on the plain and steps up or down at most one block', () => {
  expect(standHeight(plain(), 0, 0, 10)).toBe(10)
  expect(standHeight(plain({ '1,10,0': Block.Stone }), 1, 0, 10)).toBe(11)
  expect(standHeight(plain({ '1,10,0': Block.Stone, '1,11,0': Block.Stone }), 1, 0, 10)).toBeUndefined()
  expect(standHeight(plain({ '1,9,0': Block.Air }), 1, 0, 10)).toBe(9)
  expect(standHeight(plain({ '1,9,0': Block.Air, '1,8,0': Block.Air }), 1, 0, 10)).toBeUndefined()
})

test('half blocks carry a walker at their top surface', () => {
  expect(standHeight(plain({ '1,10,0': Block.OakHalf }), 1, 0, 10)).toBeCloseTo(10.5)
})

test('water, lava, missing headroom and unloaded cells are never walkable', () => {
  expect(standHeight(plain({ '1,10,0': Block.Water }), 1, 0, 10)).toBeUndefined()
  expect(standHeight(plain({ '1,9,0': Block.Lava }), 1, 0, 10)).toBeUndefined()
  expect(standHeight(plain({ '1,10,0': Block.Lava }), 1, 0, 10)).toBeUndefined()
  expect(standHeight(plain({ '1,11,0': Block.Stone }), 1, 0, 10)).toBeUndefined()
  expect(standHeight(() => UNKNOWN, 1, 0, 10)).toBeUndefined()
})

test('a stand stays safe only while its floor and headroom stay intact', () => {
  expect(safeStand(plain(), [.5, 10, .5])).toBe(true)
  expect(safeStand(plain({ '0,9,0': Block.Air, '0,8,0': Block.Air }), [.5, 10, .5])).toBe(false)
  expect(safeStand(plain({ '0,10,0': Block.Water }), [.5, 10, .5])).toBe(false)
  expect(safeStand(plain({ '0,11,0': Block.Stone }), [.5, 10, .5])).toBe(false)
})
