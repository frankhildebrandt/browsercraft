import { expect, test } from 'vitest'
import { findPath } from '../src/game/npcs/npc-path'
import { bodyClear } from '../src/game/player'
import { blocks } from '../src/blocks/catalog'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { isLava } from '../src/world/lava-level'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import lavaBelfry from '../src/world/prefabs/island/definitions/expeditions/lava-belfry'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { NAVE, STREAM, TOWER } from '../src/world/prefabs/island/parts/lava-belfry/plan'
import { isWater } from '../src/world/water-level'
import { World } from '../src/world/world'
import { accessStart, center, tour } from './support/prefab-tour'

const base = 60
/** Flat ground just below the floor, a drop of four blocks, and slopes of one block in eight and one in six. */
const grounds = {
  eben: () => base - 1,
  tief: () => base - 5,
  hang: (_x: number, z: number) => base - 1 - Math.max(0, Math.min(5, Math.floor((z + 24) / 8))),
  querhang: (x: number, _z: number) => base - 1 - Math.max(0, Math.min(5, Math.floor((x + 18) / 6))),
}

function build(seed: number, rotation: number, ground: (x: number, z: number) => number) {
  const p = new IslandPrefab(lavaBelfry, [0, base, 0], seed, prefabPalette('vulkan', lavaBelfry, seed), ground, undefined, rotation)
  const cells = new Map([...p.overview()].map(([at, id]) => [at.join(), id]))
  const read = (x: number, y: number, z: number) => cells.get(`${x},${y},${z}`) ?? (y <= ground(x, z) ? Block.Stone : Block.Air)
  return { p, read }
}

/** The whole visit: up the stream, through the portal and the old window to the bell, down to the locks, niche, stump. */
function visit(side: number): Vec3[] {
  const s = (x: number) => side * x
  const climb: Vec3[] = [[s(8), 6, 7], [s(8), 7, 5], [s(12), 10, 5], [s(12), 13, 9], [s(8), 16, 9], [s(8), 17, 7], [s(9), 17, 5], [s(12), 17, 6]]
  return [[0, 6, 10], [0, 6, 5], [s(5), 6, 7], ...climb, ...climb.slice(0, -2).reverse(), [s(5), 6, 7], [0, 6, 5],
    [s(-4), 6, 3], [s(-4), 1, -4], [s(-4), 1, -7], [s(2), 1, -7], [s(-4), 1, -7], [s(-4), 6, 3], [0, 6, 0], [0, 6, -10],
    [0, 6, 5], [s(-5), 6, 7], [s(-9), 6, 7]]
}

test('every seed leads over the stream to the bell, down to the chest and into the stump', () => {
  expect(islandPrefabCatalog.regionalFor('vulkan')).toContain(lavaBelfry)
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 16; seed++) for (const [name, ground] of Object.entries(grounds)) {
    const { p, read } = build(seed, (seed + (seed >> 2)) % 4, ground)
    const label = `${name}, Seed ${seed}`
    for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
    expect(p.accessPoints, label).toHaveLength(1)
    expect(p.chests, label).toHaveLength(1)
    const start = accessStart(p)
    expect(bodyClear(center(start), read), label).toBe(true)
    expect(tour(p, read, start, visit(p.configuration.get('Glockenturm') === 'Links' ? -1 : 1)), label).toBe('angekommen')
    expect(p.workspots.map(spot => spot.chore).sort()).toEqual(['mine', 'stock', 'sweep', 'watch'])
    for (const spot of p.workspots) {
      expect(findPath(read, center(start), spot.at, { center: [.5, base, .5], radius: 30 }), `${label}: ${spot.chore}`).toBeDefined()
    }
  }
  expect(seen.get('Putz')?.size).toBe(3)
  expect(seen.get('Turmhelm')?.size).toBe(3)
  expect(seen.get('Glockenturm')?.size).toBe(2)
}, 120_000)

test('the stream is one frozen body: grounded, without liquid, and rolling in small steps down to its rim', () => {
  for (let seed = 0; seed < 8; seed++) for (const ground of Object.values(grounds)) {
    const { p, read } = build(seed, seed % 4, ground)
    for (const [, id] of p.overview()) expect(isLava(id) || isWater(id)).toBe(false)
    const tops = new Map<string, number>()
    for (let x = -24; x <= 24; x++) for (let z = -26; z <= 18; z++) {
      // Leave out the ruin, its way up and the sign; what remains is open lava or terrain.
      if (Math.abs(x) <= TOWER.x + TOWER.half && z > -14 && z <= TOWER.z + TOWER.half + 1 || (Math.abs(x) <= 3 && z > NAVE.front)) continue
      const [wx, , wz] = p.world(x, 0, z)
      let top = ground(wx, wz)
      while (blocks[read(wx, top + 1, wz)]?.solid) top++
      for (let y = top + 1; y < base + 16; y++) expect(read(wx, y, wz), `schwebt über ${x}/${z}`).toBe(Block.Air)
      tops.set(`${x},${z}`, top)
    }
    let edges = 0, steep = 0, cliffs = 0
    for (const [key, top] of tops) {
      const [x, z] = key.split(',').map(Number)
      for (const near of [tops.get(`${x + 1},${z}`), tops.get(`${x},${z + 1}`)]) {
        if (near === undefined) continue
        edges++
        if (Math.abs(near - top) > 1) steep++
        if (Math.abs(near - top) > 3) cliffs++
      }
    }
    // Only the rolled front of the tongue may rise faster than one block per column.
    expect(steep / edges).toBeLessThan(.12)
    expect(cliffs / edges).toBeLessThan(.005)
    expect(Math.max(...tops.values())).toBeGreaterThanOrEqual(base + STREAM)
  }
}, 120_000)

test('a generated volcano island freezes the belfry into its plain, and chunks agree with the overview', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 8 && !p; i++) {
    world = new World('lava-belfry', `vulkan:Glockenturm ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'vulkan')
    p = world.terrain.prefabs.find(site => site.design === lavaBelfry)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ); cz <= chunkOf(p!.maxZ); cz++) {
    for (let cx = chunkOf(p!.minX); cx <= chunkOf(p!.maxX); cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  for (const [[x, y, z], id] of p!.overview()) expect(world!.read(x, y, z)).toBe(id)
  expect(world!.chests.read(p!.chests[0].at).count(Item.IronIngot)).toBe(3)
}, 120_000)
