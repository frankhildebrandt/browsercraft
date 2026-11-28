import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { columnVoxel } from '../src/world/column-voxels'
import { chunkOf, localOf, type Vec3 } from '../src/world/grid'
import type { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { surveyedLandmark } from '../src/world/prefabs/island/landmark-view'
import { Terrain } from '../src/world/terrain'

function island(seed: number) {
  const terrain = new Terrain(`nebelkrone:Fahlstrom ${seed}~reich`, undefined, 1024, 'oval', 'nebelkrone')
  const city = terrain.prefabs.find(site => site.design.id === 'ossuary-undercity')!
  return { terrain, city }
}

/** Trace only contiguous dry pavement with two full voxels of headroom. */
function walkableQuarters(city: IslandPrefab) {
  const width = city.maxX - city.minX + 1, depth = city.maxZ - city.minZ + 1
  const floor = Number(city.configuration.get('Sohlhöhe'))
  const layer = Array.from({ length: 3 }, () => new Uint16Array(width * depth).fill(Block.Stone))
  const index = (x: number, z: number) => (z - city.minZ) * width + x - city.minX
  const { volumes } = city.landmarkData()
  for (let i = 0; i < volumes.length; i += 7) {
    const [x, y, z, ex, ey, ez, block] = volumes.subarray(i, i + 7)
    for (let h = Math.max(y, floor); h <= Math.min(ey, floor + 2); h++) {
      for (let row = z; row <= ez; row++) layer[h - floor].fill(block, index(x, row), index(ex, row) + 1)
    }
  }
  const [sx, , sz] = city.world(0, floor - city.y + 1, 14)
  const first = index(sx, sz), pending = [first], visited = new Set(pending)
  for (let i = 0; i < pending.length; i++) {
    const at = pending[i]
    for (const next of [at - width, at + width, at - 1, at + 1]) {
      if (next < 0 || next >= width * depth || Math.abs(at % width - next % width) > 1 || visited.has(next)) continue
      if (layer[0][next] === Block.Air || layer[1][next] !== Block.Air || layer[2][next] !== Block.Air) continue
      visited.add(next)
      pending.push(next)
    }
  }
  return ([x, , z]: Vec3) => [index(x - 1, z), index(x + 1, z), index(x, z - 1), index(x, z + 1)].some(i => visited.has(i))
}

test.each([1, 4])('seed %i connects every district and chapel in an excavated footprint of at least 256²', seed => {
  const { city } = island(seed)
  expect(city.maxX - city.minX + 1).toBeGreaterThanOrEqual(256)
  expect(city.maxZ - city.minZ + 1).toBeGreaterThanOrEqual(256)
  const chests = city.chests
  expect(chests.length).toBe(Number(city.configuration.get('Saalzahl')) - 1)
  const reachable = walkableQuarters(city)
  for (const chest of chests) expect(reachable(chest.at), chest.at.join(',')).toBe(true)
})

test('seeded halls survive column regeneration and only the built tomb claims surface space', () => {
  const { city, terrain } = island(1)
  const view = surveyedLandmark(city.landmarkData())
  const chest = city.chests[0].at
  const [x, y, z] = chest, cx = chunkOf(x), cz = chunkOf(z)
  const { data, sections, oceanFloor } = terrain.generateColumn(cx, cz)
  const restored = terrain.generateSubsurface(cx, cz, data, oceanFloor ?? undefined)
  expect(restored.get(chunkOf(y))).toEqual(sections.get(chunkOf(y)))
  expect(columnVoxel({ data, sections }, localOf(x), y, localOf(z))).toBe(Block.Chest)
  expect(view.contains(chest)).toBe(true)
  expect(view.contains([x, city.y, z])).toBe(false)
  expect(terrain.prefabAt(chest)).toBe(city)
  expect(island(1).city.landmarkData().volumes).toEqual(city.landmarkData().volumes)
  expect(island(4).city.configuration.get('Saalzahl')).not.toBe(city.configuration.get('Saalzahl'))
})
