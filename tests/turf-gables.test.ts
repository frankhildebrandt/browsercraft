import { expect, test } from 'vitest'
import { isSolid } from '../src/blocks/catalog'
import { safeStand } from '../src/game/npcs/npc-ground'
import { bodyClear } from '../src/game/player'
import { bedPartner } from '../src/world/bed'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import turfGables from '../src/world/prefabs/island/definitions/expeditions/turf-gables'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { FLANK, FRONT, moundTop, PARLOUR, WING } from '../src/world/prefabs/island/parts/turf-gables/mound'
import { World } from '../src/world/world'
import { accessStart, center, prefabReader, tour } from './support/prefab-tour'

const build = (seed: number, surface: (x: number, z: number) => number) =>
  new IslandPrefab(turfGables, [6, 70, 1], seed, prefabPalette('birkenhain', turfGables, seed), surface, undefined, seed % 4)
const doorSide = (p: IslandPrefab) => p.configuration.get('Hintertür') === 'Links' ? -1 : 1
const smokeHole = [-WING.axis, WING.back + 1] as const

test('the turf closes over every room, and only the kitchen has a hole for its smoke', () => {
  for (let seed = 0; seed < 4; seed++) {
    const p = build(seed, () => 69)
    const doors: [number, number][] = [[FRONT.axes[0], FRONT.facade], [FRONT.axes[2], FRONT.facade], [FRONT.axes[4], FRONT.facade],
      [doorSide(p) * PARLOUR.gable, PARLOUR.axis]]
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const open = (x: number, y: number, z: number) => {
      if (y < 1 || doors.some(([dx, dz]) => dx === x && dz === z)) return false
      const id = at(x, y, z)
      return id === undefined || id === Block.Air || !isSolid(id)
    }
    const reached = new Set<string>(), queue: Vec3[] = FRONT.axes.map(axis => [axis, 1, FRONT.back + 4])
    while (queue.length) {
      const [x, y, z] = queue.pop()!
      const key = `${x},${y},${z}`
      if (reached.has(key) || !open(x, y, z)) continue
      reached.add(key)
      if (x === smokeHole[0] && z === smokeHole[1] && y > 9) continue
      expect(y, `offen bei ${key}`).toBeLessThan(x === smokeHole[0] && z === smokeHole[1] ? 10 : moundTop(x, z) ?? -1)
      queue.push([x + 1, y, z], [x - 1, y, z], [x, y + 1, z], [x, y - 1, z], [x, y, z + 1], [x, y, z - 1])
    }
    // One walk joins the hall with both parlours, the passage, the kitchen, the larder and the back room.
    for (const [x, z] of [[0, 4], [-6, 4], [6, 4], [0, 0], [-4, -2], [4, -3], [5, -10]]) expect(reached.has(`${x},1,${z}`), `${[x, z]}`).toBe(true)
    expect(at(smokeHole[0], 9, smokeHole[1])).toBe(Block.Air)
  }
})

test('every seed leads from the yard through the passage to the parlour, out of the back door and into the side houses', () => {
  expect(islandPrefabCatalog.regionalFor('birkenhain')).toContain(turfGables)
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 16; seed++) for (const drop of [1, 4]) {
    const ground = 70 - drop
    const p = build(seed, () => ground)
    for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
    expect(p.accessPoints).toHaveLength(1)
    expect(p.chests).toHaveLength(1)
    const read = prefabReader(p, ground)
    expect(p.workspots.map(spot => spot.chore).sort()).toEqual(['harvest', 'harvest', 'stock', 'stoke', 'sweep', 'water'])
    for (const { at } of p.workspots) expect(safeStand(read, at)).toBe(true)
    const beds = [...p.overview()].filter(([, block]) => block >= Block.Bed && block < Block.Bed + 4)
    expect(beds).toHaveLength(8)
    for (const [cell, block] of beds) expect(p.writtenBlock(bedPartner(cell, block)!.cell)).toBe(bedPartner(cell, block)!.block)
    const start = accessStart(p)
    expect(bodyClear(center(start), read)).toBe(true)
    const side = doorSide(p)
    const stops: Vec3[] = [[0, 1, 10], [0, 1, 6], [0, 1, 4], [-5, 1, 4], [0, 1, 4], [5, 1, 4], [0, 1, 4], [0, 1, 0],
      [0, 1, -3], [-4, 1, -3], [0, 1, -3], [4, 1, -3], [0, 1, -3], [0, 1, -10], [4, 1, -10], [side * 6, 1, -10],
      [side * (PARLOUR.gable + drop + 1), 1 - drop, -10]]
    expect(tour(p, read, start, stops), `seed ${seed}, ${drop} tief`).toBe('angekommen')
    for (const axis of [FRONT.axes[0], FRONT.axes[4]]) {
      expect(tour(p, read, start, [[0, 1, 11], [axis, 1, 11], [axis, 1, 6]]), `seed ${seed}`).toBe('angekommen')
    }
  }
  for (const feature of ['Giebelfarbe', 'Dachbewuchs']) expect(seen.get(feature)?.size).toBe(3)
  expect(seen.get('Hintertür')?.size).toBe(2)
}, 120_000)

test('on a slope the mound, its banks and the yard reach the ground everywhere', () => {
  const slope = (x: number, z: number) => 69 - Math.max(0, Math.round((z + 14) / 8)) - Math.max(0, Math.round(x / 12))
  const p = build(4, slope)
  expect(p.rotation).toBe(0)
  for (let x = -FLANK; x <= FLANK; x++) for (let z = -16; z <= 24; z++) {
    const [wx, , wz] = p.world(x, 0, z)
    const surface = slope(wx, wz)
    const lowest = Array.from({ length: 12 }, (_, i) => surface + 1 + i).find(y => {
      const id = p.writtenBlock([wx, y, wz])
      return id !== undefined && id !== Block.Air
    })
    if (lowest !== undefined && lowest < 71) expect(lowest, `${[x, z]}`).toBe(surface + 1)
  }
})

test('a generated birch island raises the gables where its overview and chunks agree', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 12 && !p; i++) {
    world = new World('turf-gables', `birkenhain:Giebelzeile ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'birkenhain')
    p = world.terrain.prefabs.find(site => site.design === turfGables)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ); cz <= chunkOf(p!.maxZ); cz++) {
    for (let cx = chunkOf(p!.minX); cx <= chunkOf(p!.maxX); cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  for (const [[x, y, z], id] of p!.overview()) expect(world!.read(x, y, z)).toBe(id)
  expect(world!.chests.read(p!.chests[0].at).count(Item.OatCakes)).toBe(3)
}, 120_000)
