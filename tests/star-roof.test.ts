import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { bodyClear } from '../src/game/player'
import { findPath } from '../src/game/npcs/npc-path'
import { safeStand } from '../src/game/npcs/npc-ground'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import starRoof from '../src/world/prefabs/island/definitions/expeditions/star-roof'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { LOFT, ROOF, STAR_ROWS } from '../src/world/prefabs/island/parts/star-roof/plan'
import { World } from '../src/world/world'
import { accessStart, center, prefabReader, tour } from './support/prefab-tour'

const build = (seed: number, ground = 69, rotation = seed % 4) =>
  new IslandPrefab(starRoof, [6, 70, 1], seed, prefabPalette('suedsee', starRoof, seed), () => ground, undefined, rotation)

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

const route: Vec3[] = [[0, 1, 17], [0, 1, 10], [0, 1, 7], [0, 1, 0], [-2, 1, -1], [-2, 6, LOFT.front], [-1, 6, -9], [2, 6, LOFT.back + 2]]

/** Flood the open cells above the eaves from over the crown and return those it reaches, as `x,y,z`. */
function skyCells(p: IslandPrefab) {
  const { half, back, front, eave } = ROOF
  const open = (x: number, y: number, z: number) => (p.writtenBlock(p.world(x, y, z)) ?? Block.Air) === Block.Air
  const queue: Vec3[] = [[-half - 1, 18, back - 1]]
  const seen = new Set([queue[0].join()])
  for (const [x, y, z] of queue) for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
    const next: Vec3 = [x + dx, y + dy, z + dz]
    if (Math.abs(next[0]) > half + 1 || next[2] < back - 1 || next[2] > front + 1 || next[1] < eave || next[1] > 18) continue
    if (seen.has(next.join()) || !open(...next)) continue
    seen.add(next.join())
    queue.push(next)
  }
  return seen
}

test('the thatch closes over the whole hall in both end shapes', () => {
  const ends = new Set<string | number>()
  for (let seed = 0; seed < 12; seed++) {
    const p = build(seed)
    ends.add(p.configuration.get('Dachende')!)
    const sky = skyCells(p)
    expect(sky.has([0, 16, 0].join())).toBe(true)
    for (let x = -ROOF.half + 2; x < ROOF.half - 1; x++) for (let z = ROOF.back + 2; z < ROOF.front - 1; z++) {
      expect(sky.has([x, ROOF.eave + 1, z].join()), `seed ${seed}: ${x}, ${z}`).toBe(false)
    }
  }
  expect(ends.size).toBe(2)
})

test('daylight reaches the hall floor and all four sides stay open between the coral slabs', () => {
  const p = build(2)
  const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z)) ?? Block.Air
  let floor = 0, lit = 0
  for (let x = -7; x <= 7; x++) for (let z = LOFT.front + 1; z < ROOF.front - 1; z++) {
    floor++
    lit += Number(Array.from({ length: 14 }, (_, i) => at(x, i + 1, z)).every(id => !blocks[id]?.occludes))
  }
  expect(lit / floor).toBeGreaterThan(.75)
  for (const s of [-1, 1]) {
    const gaps = Array.from({ length: 24 }, (_, i) => ROOF.back + 1 + i)
      .filter(z => at(s * (ROOF.half - 1), 1, z) === Block.Air && at(s * (ROOF.half - 1), 2, z) === Block.Air)
    expect(gaps.length).toBeGreaterThanOrEqual(14)
  }
})

test('every seed leads from the bearing stones under the eaves to the chest on the loft', () => {
  expect(islandPrefabCatalog.regionalFor('suedsee')).toContain(starRoof)
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 16; seed++) for (const drop of [1, 5]) {
    const ground = 70 - drop
    const p = build(seed, ground)
    for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
    expect(p.accessPoints).toHaveLength(1)
    expect(p.chests).toHaveLength(1)
    const read = cachedReader(p, ground)
    const start = accessStart(p)
    expect(bodyClear(center(start), read)).toBe(true)
    expect(tour(p, read, start, route), `seed ${seed}, drop ${drop}`).toBe('angekommen')
    expect(p.workspots.map(spot => spot.chore).sort()).toEqual(['study', 'sweep', 'watch'])
    for (const { chore, at } of p.workspots) {
      expect(safeStand(read, at), chore).toBe(true)
      expect(findPath(read, center(start), at, { center: center(start), radius: 40 }), `seed ${seed}: ${chore}`).toBeDefined()
    }
    expect(p.writtenBlock(p.world(1, 4, STAR_ROWS[2]))).toBe(Block.PearlShell)
  }
  for (const feature of ['Dachende', 'Peilsteine', 'Bodenmatten']) expect(seen.get(feature)?.size, feature).toBe(2)
}, 60_000)

test('a generated Südsee island raises the roof where its overview and chunks agree', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 12 && !p; i++) {
    world = new World('star-roof', `suedsee:Sternendach ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'suedsee')
    p = world.terrain.prefabs.find(site => site.design === starRoof)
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
  expect(world!.chests.read(chest.at).count(Item.Sunprism)).toBe(1)
}, 90_000)
