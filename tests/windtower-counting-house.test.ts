import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { findPath } from '../src/game/npcs/npc-path'
import { safeStand } from '../src/game/npcs/npc-ground'
import { bodyClear } from '../src/game/player'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import countingHouse from '../src/world/prefabs/island/definitions/expeditions/windtower-counting-house'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { COURT, HOUSE, TOWER } from '../src/world/prefabs/island/parts/windtower-counting-house/plan'
import { World } from '../src/world/world'
import { accessStart, center, prefabReader, tour } from './support/prefab-tour'

const build = (seed: number, ground = 59, rotation = seed % 4) =>
  new IslandPrefab(countingHouse, [4, 60, -9], seed, prefabPalette('perlenlagune', countingHouse, seed), () => ground, undefined, rotation)

/** The tower stands on either rear corner, so routes are given for the left one and mirrored for the right. */
const sideOf = (p: IslandPrefab) => p.configuration.get('Windturm') === 'links hinten' ? 1 : -1
const reader = (p: IslandPrefab) => (x: number, y: number, z: number) => p.writtenBlock(p.world(sideOf(p) * x, y, z)) ?? Block.Air

/** Remember every cell: the path search reads the same ones over and over. */
function cachedReader(p: IslandPrefab, ground: number) {
  const read = prefabReader(p, ground), cells = new Map<string, number>()
  return (x: number, y: number, z: number) => {
    const key = `${x},${y},${z}`
    const id = cells.get(key) ?? read(x, y, z)
    cells.set(key, id)
    return id
  }
}

const rooms: Vec3[] = [
  [0, 1, 11], [0, 1, 8], [0, 1, 5], [0, 1, 0], [-4, 1, 0], [-6, 1, 0], [-6, 1, -5], [-7, 1, -8], [-6, 1, -5], [-6, 1, 0], [0, 1, 0],
  [0, 1, -5], [0, 1, -7], [6, 1, -7], [6, 1, -5], [6, 1, 0], [6, 1, -5], [5, 1, -7], [2, 1, -7], [2, 1, -8], [7, 6, -8], [7, 6, -6],
  [6, 6, 3], [6, 6, 6], [6, 6, 7], [-5, 6, 7],
]

test('the roof covers every wing, only the court and the flight of stairs stay open', () => {
  for (const seed of [0, 1, 2, 3, 4, 5]) {
    const at = reader(build(seed))
    const holes: string[] = []
    for (let x = -HOUSE.x; x <= HOUSE.x; x++) for (let z = -HOUSE.z; z <= HOUSE.z; z++) {
      const inTower = Math.abs(x - TOWER.x) <= TOWER.half && Math.abs(z - TOWER.z) <= TOWER.half
      if (inTower || (Math.abs(x) <= COURT.x && Math.abs(z) <= COURT.z)) continue
      if (!blocks[at(x, HOUSE.roof, z)]?.occludes) holes.push(`${x},${z}`)
    }
    expect(holes.sort()).toEqual([4, 5, 6, 7].flatMap(x => [`${x},-8`, `${x},-9`]).sort())
  }
})

test('the wind tower has two open slits on each side and is closed against rain, and the well cannot run out', () => {
  for (const seed of [0, 1, 2, 3, 4, 5]) {
    const at = reader(build(seed))
    const { x, z, half, slit, top } = TOWER
    for (const s of [-half, half]) for (const a of [-1, 1]) for (const [cx, cz, ix, iz] of
      [[x + a, z + s, x + a, z + s / 2], [x + s, z + a, x + s / 2, z + a]]) {
      for (let y = slit; y < top - 1; y++) expect(at(cx, y, cz)).toBe(Block.Air)
      for (let y = 4; y < top; y++) expect(at(ix, y, iz), 'open shaft behind each slit').toBe(Block.Air)
    }
    for (let dx = -half; dx <= half; dx++) for (let dz = -half; dz <= half; dz++) expect(blocks[at(x + dx, top, z + dz)]?.occludes).toBe(true)
    expect(at(2, 0, 2)).toBe(Block.Water)
    for (const [wx, wy, wz] of [[1, 0, 2], [3, 0, 2], [2, 0, 1], [2, 0, 3], [2, -1, 2]]) expect(blocks[at(wx, wy, wz)]?.occludes).toBe(true)
  }
})

test('every seed leads through all rooms, up to the roof and into the reception room', () => {
  expect(islandPrefabCatalog.regionalFor('perlenlagune')).toContain(countingHouse)
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 16; seed++) for (const drop of [1, 5]) {
    const ground = 60 - drop
    const p = build(seed, ground)
    for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
    expect(p.accessPoints).toHaveLength(1)
    expect(p.chests).toHaveLength(1)
    const read = cachedReader(p, ground), side = sideOf(p)
    const start = accessStart(p)
    expect(bodyClear(center(start), read)).toBe(true)
    expect(tour(p, read, start, rooms.map(([x, y, z]): Vec3 => [side * x, y, z])), `seed ${seed}, drop ${drop}`).toBe('angekommen')
    expect(p.workspots.map(spot => spot.chore).sort()).toEqual(['stock', 'study', 'sweep', 'water'])
    for (const { chore, at } of p.workspots) {
      expect(safeStand(read, at), chore).toBe(true)
      expect(findPath(read, center(start), at, { center: center(start), radius: 30 }), `seed ${seed}: ${chore}`).toBeDefined()
    }
  }
  expect(seen.get('Putzfelder')?.size).toBe(3)
  expect(seen.get('Glasband')?.size).toBe(3)
  expect(seen.get('Windturm')?.size).toBe(2)
}, 60_000)

test('a generated pearl lagoon raises the house where its overview and chunks agree', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 12 && !p; i++) {
    world = new World('counting-house', `perlenlagune:Zählhaus ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'perlenlagune')
    p = world.terrain.prefabs.find(site => site.design === countingHouse)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ); cz <= chunkOf(p!.maxZ); cz++) {
    for (let cx = chunkOf(p!.minX); cx <= chunkOf(p!.maxX); cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  for (const [[x, y, z], id] of p!.overview()) expect(world!.read(x, y, z)).toBe(id)
  const [chest] = p!.chests
  expect(world!.chests.read(chest.at).count(Item.BrinePearl)).toBe(4)
  expect(world!.chests.read(chest.at).count(Item.Opal)).toBe(1)
}, 90_000)
