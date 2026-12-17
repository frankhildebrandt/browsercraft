import { expect, test } from 'vitest'
import { trailKey } from '../src/world/graded-trail'
import { HEIGHT, MAX_ISLAND_WIDTH, MIN_Y } from '../src/world/grid'
import { packPaths, pathAt } from 'slop3.js/terrain/path-table'

test('the survey keeps zero, negative coordinates, signed heights and every block bit after transfer', () => {
  expect(pathAt(packPaths([]), 0)).toBeUndefined()
  const half = MAX_ISLAND_WIDTH / 2
  const paths: [number, number, number][] = [[0, 0, 0], [trailKey(-half, -half), MIN_Y, 65535],
    [trailKey(half - 1, half - 1), HEIGHT - 1, 32768]]
  for (let z = -128; z < 128; z++) paths.push([trailKey(-1, z), z, 40000 + z])
  const table = packPaths(paths)
  expect(table.byteLength).toBeLessThanOrEqual(paths.length * 12 + 4)
  const moved = structuredClone(table, { transfer: [table.buffer] })
  for (const [key, y, block] of paths) expect(pathAt(moved, key)).toEqual([y, block])
  for (let z = -128; z < 128; z++) expect(pathAt(moved, trailKey(1, z))).toBeUndefined()
})
