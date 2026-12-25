import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { carpetHatchId } from '../src/blocks/families/carpet-hatch'
import { bodyClear } from '../src/game/player'
import type { IslandBiome } from '../src/world/biomes'
import { Block } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'
import { buriedTemple, TEMPLE } from '../src/world/prefabs/buried-temple/temple'
import fireTemple from '../src/world/prefabs/island/definitions/expeditions/fire-temple'
import ziggurat from '../src/world/prefabs/island/definitions/expeditions/ziggurat'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import type { PrefabDesign } from '../src/world/prefabs/island/prefab-design'
import { OUTER } from '../src/world/prefabs/island/parts/fire-temple/hall'
import { HALL, HATCH } from '../src/world/prefabs/island/parts/ziggurat/shrine'
import { STAIR, SUMMIT, TERRACES } from '../src/world/prefabs/island/parts/ziggurat/terraces'
import { Terrain } from '../src/world/terrain'
import { flood, terrainReader } from './helpers/terrain-reader'
import { accessStart, center, prefabReader, tour } from './support/prefab-tour'

const wall = TERRACES[0]
const routes: readonly (readonly [PrefabDesign, readonly Vec3[]])[] = [
  [ziggurat, [[0, 1, STAIR.foot + 2], [0, SUMMIT + 1, STAIR.top - 1], [0, SUMMIT + 1, 1]]],
  [ziggurat, [[0, 1, STAIR.foot + 4], [4, 1, STAIR.foot + 3], [9, 1, wall + 6], [9, 1, wall + 2], [3, 6, wall + 2], [3, 6, wall - 1]]],
  [fireTemple, [[0, 1, OUTER], [0, 1, 7], [0, 1, 3]]],
]

test.each(routes)('$name can be entered on foot from its approach', (design, stops) => {
  for (let seed = 0; seed < 8; seed++) for (const drop of [1, 5]) {
    const p = new IslandPrefab(design, [4, 70, -6], seed, prefabPalette('wueste', design, seed), () => 70 - drop, undefined, seed % 4)
    expect(p.chests).toHaveLength(1)
    const read = prefabReader(p, 70 - drop), start = accessStart(p)
    expect(bodyClear(center(start), read)).toBe(true)
    expect(tour(p, read, start, stops), `seed ${seed}, drop ${drop}`).toBe('angekommen')
  }
})

test('the rug before the ziggurat altar opens the shaft to the burial hall', () => {
  const p = new IslandPrefab(ziggurat, [0, 70, 0], 3, prefabPalette('wueste', ziggurat, 3), () => 69, undefined, 0)
  const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))!
  expect(at(HATCH.x, SUMMIT, HATCH.z)).toBe(carpetHatchId(3))
  for (let y = 1; y < SUMMIT; y++) expect(at(HATCH.x, y, HATCH.z)).toBe(Block.OakLadder + 3)
  const [{ at: chest }] = p.chests
  expect(flood(p.world(HATCH.x, 1, HATCH.z), cell => !blocks[p.writtenBlock(cell) ?? Block.Stone]?.solid,
    ([x, , z]) => Math.abs(x - chest[0]) + Math.abs(z - chest[2]) === 1)).toBe(true)
  expect(chest[1]).toBe(p.y + 1)
  expect(HALL.back).toBeGreaterThan(-TERRACES[0])
})

const find = (biome: IslandBiome, id: string) => {
  for (let i = 0; i < 6; i++) {
    const terrain = new Terrain(`${biome}:Tempel ${i}~reich`, undefined, 768, 'oval', biome)
    const prefab = terrain.prefabs.find(({ design }) => design.id === id)
    if (prefab) return { terrain, prefab }
  }
}

test.each([['wueste', ziggurat.id], ['sumpf', ziggurat.id], ['vulkan', fireTemple.id], ['mediterran', fireTemple.id]] as const)(
  'islands of the %s biome raise %s', (biome, id) => {
    const site = find(biome, id)!
    expect(site).toBeDefined()
    const read = terrainReader(site.terrain)
    for (const { at } of site.prefab.chests) expect(read(...at)).toBe(Block.Chest)
  }, 30_000)

test('a buried temple faces its cavern and keeps the treasury behind a turning wall', () => {
  const { terrain, prefab } = find('temperate', buriedTemple.id)!
  const read = terrainReader(terrain)
  const open = (at: Vec3) => !blocks[read(...at)]?.solid
  const door = (at: Vec3) => read(...at) >= Block.TurningWall && read(...at) < Block.TurningWall + 16
  const start = prefab.world(0, 1, TEMPLE.front - 2)
  const outside = ([x, , z]: Vec3) => x < prefab.minX || x > prefab.maxX || z < prefab.minZ || z > prefab.maxZ
  expect(flood(start, open, at => outside(at) && Math.hypot(at[0] - start[0], at[2] - start[2]) > 24)).toBe(true)
  const inside = (at: Vec3) => !outside(at)
  for (const { at: [x, y, z] } of prefab.chests) {
    const beside = (at: Vec3) => at[1] === y && Math.abs(at[0] - x) + Math.abs(at[2] - z) === 1
    expect(flood(start, at => inside(at) && open(at), beside)).toBe(false)
    expect(flood(start, at => inside(at) && (open(at) || door(at)), beside)).toBe(true)
  }
}, 30_000)
