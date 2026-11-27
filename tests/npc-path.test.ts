import { expect, test } from 'vitest'
import { findPath, wanderPath } from '../src/game/npcs/npc-path'
import { Block } from '../src/world/block-ids'
import type { BlockReader, Vec3 } from '../src/world/grid'

const start: Vec3 = [.5, 10, .5]
const area = { center: start, radius: 6 }

function plain(edit: (x: number, y: number, z: number) => number | undefined = () => undefined): BlockReader {
  return (x, y, z) => edit(x, y, z) ?? (y < 10 ? Block.Stone : Block.Air)
}

const stepsAreGentle = (path: readonly Vec3[]) => [start, ...path].every((point, index, all) => index === 0 ||
  (Math.abs(point[1] - all[index - 1][1]) <= 1 && Math.max(Math.abs(point[0] - all[index - 1][0]), Math.abs(point[2] - all[index - 1][2])) <= 1))

test('a path leads around a wall and only moves between neighbouring cells', () => {
  const wall = plain((x, y, z) => x === 2 && z > -4 && z < 4 && y < 12 ? Block.Stone : undefined)
  const path = findPath(wall, start, [4.5, 10, .5], area)!
  expect(path.at(-1)).toEqual([4.5, 10, .5])
  expect(path.some(([x, , z]) => x === 2.5 && z > -4 && z < 4)).toBe(false)
  expect(stepsAreGentle(path)).toBe(true)
})

test('a path climbs a one-block terrace but no two-block cliff', () => {
  const terrace = plain((x, y) => x >= 3 && y === 10 ? Block.Stone : undefined)
  expect(findPath(terrace, start, [4.5, 11, .5], area)?.at(-1)).toEqual([4.5, 11, .5])
  const cliff = plain((x, y) => x >= 3 && y <= 11 && y >= 10 ? Block.Stone : undefined)
  expect(findPath(cliff, start, [4.5, 12, .5], area)).toBeUndefined()
})

test('a path never crosses water, lava or a deep drop, even when that is the only way', () => {
  for (const hazard of [Block.Water, Block.Lava, Block.Air]) {
    const moat = plain((x, y) => x === 2 && y >= 7 && y <= 9 ? hazard : undefined)
    expect(findPath(moat, start, [4.5, 10, .5], area)).toBeUndefined()
  }
})

test('wandering stays within the radius around the home and picks varied reachable targets', () => {
  const targets = new Set<string>()
  for (let roll = 0; roll < 1; roll += .05) {
    const path = wanderPath(plain(), start, area, roll, 3)!
    const [x, , z] = path.at(-1)!
    expect(Math.max(Math.abs(x - start[0]), Math.abs(z - start[2]))).toBeLessThanOrEqual(6)
    expect(Math.hypot(x - start[0], z - start[2])).toBeGreaterThanOrEqual(3)
    expect(stepsAreGentle(path)).toBe(true)
    targets.add(`${x},${z}`)
  }
  expect(targets.size).toBeGreaterThan(10)
})

test('a walker boxed in on its own cell has nowhere to wander', () => {
  const box = plain((x, y, z) => (x !== 0 || z !== 0) && Math.abs(x) <= 1 && Math.abs(z) <= 1 && y < 12 ? Block.Stone : undefined)
  expect(wanderPath(box, start, area, .5, 3)).toBeUndefined()
})
