import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { bodyClear } from '../src/game/player'
import { findPath } from '../src/game/npcs/npc-path'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import corbelTowerHouse from '../src/world/prefabs/island/definitions/expeditions/corbel-tower-house'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { BAKERY, COURT, DOOR, HOUSE, KEEP, STOREY } from '../src/world/prefabs/island/parts/corbel-tower-house/plan'
import { isWater } from '../src/world/water-level'
import { World } from '../src/world/world'
import { accessStart, center, tour } from './support/prefab-tour'

const base = 60
/** Flat ground just below the floor, a drop of five blocks, and slopes towards the gate and across the house. */
const grounds = {
  eben: () => base - 1,
  tief: () => base - 5,
  hang: (_x: number, z: number) => base - 1 - Math.max(0, Math.min(4, Math.floor((z + 13) / 6))),
  querhang: (x: number, _z: number) => base - 1 - Math.max(0, Math.min(4, Math.floor((x + 12) / 6))),
}

function build(seed: number, rotation: number, ground: (x: number, z: number) => number) {
  const p = new IslandPrefab(corbelTowerHouse, [0, base, 0], seed, prefabPalette('basaltwueste', corbelTowerHouse, seed), ground, undefined, rotation)
  const cells = new Map([...p.overview()].map(([at, id]) => [at.join(), id]))
  const read = (x: number, y: number, z: number) => cells.get(`${x},${y},${z}`) ?? (y <= ground(x, z) ? Block.Stone : Block.Air)
  return { p, read, local: (x: number, y: number, z: number) => read(...p.world(x, y, z)) }
}

/** Into the court, bakery and store, up the outer flights to the roof, then through the tower to the platform and chest. */
function visit(storeys: number): Vec3[] {
  const lane = HOUSE.z1 + 1, up = STOREY + 1, roof = 2 * STOREY + 1
  const climb = (k: number): Vec3[] => [[5, k * STOREY + 1, KEEP.z], [5, k * STOREY + 2, KEEP.z - 2], [9, (k + 1) * STOREY + 1, KEEP.z - 2], [9, (k + 1) * STOREY + 1, KEEP.z - 1]]
  const platform = Array.from({ length: storeys - 2 }, (_, k) => climb(k + 2)).flat()
  const down = (k: number): Vec3[] => [[9, (k + 1) * STOREY + 1, KEEP.z - 1], [9, (k + 1) * STOREY + 1, KEEP.z - 2], [5, k * STOREY + 2, KEEP.z - 2], [5, k * STOREY + 1, KEEP.z]]
  return [[0, 1, 8], [0, 1, 3], [BAKERY.x1, 1, 0], [-6, 1, 0], [BAKERY.x1, 1, 0], [DOOR, 1, lane], [DOOR, 1, -7], [3, 1, -8],
    [5, 1, -8], ...climb(0), [5, up, -8], [3, up, -8], [DOOR, up, -7], [DOOR, up, lane], [BAKERY.x1, up, lane], [-6, up, -2], [-8, up, -3],
    [-8, up + 1, lane], [BAKERY.x1, roof, lane], [BAKERY.x1, roof, HOUSE.z1], [-3, roof, -7], [3, roof, -8], [5, roof, -8], ...platform,
    ...down(storeys - 1), [7, (storeys - 1) * STOREY + 1, -8]]
}

test('every seed leads through court, bakery and store over the outer stairs to the tower chest', () => {
  expect(islandPrefabCatalog.regionalFor('basaltwueste')).toContain(corbelTowerHouse)
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 16; seed++) for (const [name, ground] of Object.entries(grounds)) {
    const { p, read } = build(seed, (seed + (seed >> 2)) % 4, ground)
    const label = `${name}, Seed ${seed}`
    for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
    expect(p.accessPoints, label).toHaveLength(1)
    expect(p.chests, label).toHaveLength(1)
    const start = accessStart(p)
    expect(bodyClear(center(start), read), label).toBe(true)
    expect(tour(p, read, start, visit(p.configuration.get('Turmgeschosse') as number)), label).toBe('angekommen')
    expect(p.workspots.map(spot => spot.chore).sort()).toEqual(['stock', 'stoke', 'sweep', 'watch'])
    for (const spot of p.workspots) {
      expect(findPath(read, center(start), spot.at, { center: [.5, base, .5], radius: 30 }), `${label}: ${spot.chore}`).toBeDefined()
    }
  }
  for (const key of ['Kalkung', 'Fugen', 'Turmgeschosse', 'Sonnensegel']) expect(seen.get(key)?.size, key).toBe(2)
}, 120_000)

test('steps hang free on one wall, ceilings and roofs are closed, plinth and water stay put', () => {
  for (let seed = 0; seed < 8; seed++) for (const ground of Object.values(grounds)) {
    const { p, read, local } = build(seed, seed % 4, ground)
    const solid = (x: number, y: number, z: number) => Boolean(blocks[local(x, y, z)]?.solid)
    const lane = HOUSE.z1 + 1
    for (let step = 0; step < STOREY; step++) {
      for (const [x, y] of [[DOOR + 5 - step, 1 + step], [BAKERY.x0 + 1 + step, STOREY + 1 + step]]) {
        expect(local(x, y, lane), `Stufe ${x}/${y}`).toBeGreaterThanOrEqual(Block.BasaltStairs)
        expect(local(x, y, lane)).toBeLessThan(Block.BasaltStairs + 4)
        expect(solid(x, y, HOUSE.z1), `Wand hinter ${x}/${y}`).toBe(true)
        // Only the bottom step rests on a floor.
        if (step) expect(local(x, y - 1, lane), `unter ${x}/${y}`).toBe(Block.Air)
      }
    }
    for (let x = HOUSE.x0; x < HOUSE.x1; x++) for (let z: number = HOUSE.z0; z <= HOUSE.z1; z++) {
      expect(solid(x, 2 * STOREY, z), `Dach ${x}/${z}`).toBe(true)
    }
    for (let x = BAKERY.x0; x <= BAKERY.x1; x++) for (let z: number = BAKERY.z0; z <= BAKERY.z1; z++) {
      expect(solid(x, STOREY, z), `Terrasse ${x}/${z}`).toBe(true)
    }
    for (let x = COURT.x0; x <= COURT.x1; x++) for (let z = HOUSE.z0; z <= COURT.z1; z++) {
      const [wx, , wz] = p.world(x, 0, z)
      for (let y = ground(wx, wz) + 1; y < base; y++) expect(read(wx, y, wz), `Sockel ${x}/${z}`).not.toBe(Block.Air)
    }
    let water = 0
    for (const [[x, y, z], id] of p.overview()) if (isWater(id)) {
      water++
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]) {
        const near = read(x + dx, y + dy, z + dz)
        expect(isWater(near) || blocks[near]?.solid, 'Trog ist dicht').toBeTruthy()
      }
    }
    expect(water).toBe(8)
  }
}, 120_000)

test('a generated basalt desert founds the house on its terraces, and chunks agree with the overview', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 8 && !p; i++) {
    world = new World('corbel-tower-house', `basaltwueste:Kragsteinhaus ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'basaltwueste')
    p = world.terrain.prefabs.find(site => site.design === corbelTowerHouse)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ); cz <= chunkOf(p!.maxZ); cz++) {
    for (let cx = chunkOf(p!.minX); cx <= chunkOf(p!.maxX); cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  for (const [[x, y, z], id] of p!.overview()) expect(world!.read(x, y, z)).toBe(id)
  expect(world!.chests.read(p!.chests[0].at).count(Item.TitaniumIngot)).toBe(1)
}, 120_000)
