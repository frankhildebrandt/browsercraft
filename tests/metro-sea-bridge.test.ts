import { expect, test } from 'vitest'
import type { IslandBiome } from '../src/world/biomes'
import { Block } from '../src/world/block-ids'
import { columnVoxel } from '../src/world/column-voxels'
import { GENERATOR_VERSION, chunkOf, localOf, SIZE } from '../src/world/grid'
import type { IslandWidth } from '../src/world/island-size'
import { openAir, railHeight } from '../src/world/metro/grades'
import { Terrain } from '../src/world/terrain'
import { terrainReader } from './metro-walk'

const seaBridges: readonly [seed: string, size: IslandWidth, biome: IslandBiome, line: number, x: number, z: number, axis: 0 | 1][] = [
  ['Bergbogen~wild', 3072, 'kreidebruch', 2, 438, -416, 1],
  ['GB3Z4US~reich', 10000, 'alpen', 2, -565, -1344, 1],
]

test.each(seaBridges)('the sea viaduct on %s rests on the seabed and preserves a navigable water column', (seed, size, biome, id, x, z, axis) => {
  const terrain = new Terrain(seed, GENERATOR_VERSION, size, 'archipelago', biome)
  const line = terrain.metro!.network.lines[id]
  const read = terrainReader(terrain), bed = terrain.surface(x, z), sea = terrain.waterlineAt(x, z)
  const rail = Math.round(railHeight(line, x, z))
  expect(openAir(line, x, z)).toBe(true)
  expect(bed).toBeLessThan(sea - 8)
  expect(rail - sea).toBeGreaterThanOrEqual(7)
  expect(read(x, rail, z)).toBe(axis === 0 ? Block.MetroRailX : Block.MetroRailZ)
  for (let y = bed; y < rail; y++) expect([Block.Air, Block.Water]).not.toContain(read(x, y, z))
  expect(localOf(axis === 0 ? x : z)).toBe(0)
  for (const along of [-1, 2]) for (const across of [-2, 2]) {
    const px = x + (axis === 0 ? along : across), pz = z + (axis === 1 ? along : across)
    expect(read(px, bed + 3, pz)).toBe(Block.BasaltBricks)
    expect(read(px, rail - 3, pz)).toBe(Block.GraniteAshlar)
  }

  const cx = chunkOf(x), cz = chunkOf(z), lx = localOf(x), lz = localOf(z)
  const column = terrain.generateColumn(cx, cz)
  expect(column.oceanFloor?.[lx + lz * SIZE] ?? 0).toBe(Math.min(0, bed))
  const oceanFloor = terrain.underwaterFloors(cx, cz, column.data)
  expect(oceanFloor).toEqual(column.oceanFloor)
  const restored = { data: column.data, oceanFloor, sections: terrain.generateSubsurface(cx, cz, column.data, oceanFloor) }
  for (const y of [bed, bed + 1, -1, 0]) expect(columnVoxel(restored, lx, y, lz)).toBe(read(x, y, z))

  for (const across of [-3, 0, 3]) {
    const mx = x + (axis === 0 ? 16 : across), mz = z + (axis === 1 ? 16 : across)
    const bottom = terrain.surface(mx, mz)
    for (let y = bottom + 8; y <= sea; y++) expect(read(mx, y, mz)).toBe(Block.Water)
    for (let y = sea + 1; y <= sea + 4; y++) expect(read(mx, y, mz)).toBe(Block.Air)
  }
}, 30000)
