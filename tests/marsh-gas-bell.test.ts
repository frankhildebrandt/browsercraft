import { expect, test } from 'vitest'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { npcRoles } from '../src/game/npcs/npc-roles'
import { safeStand } from '../src/game/npcs/npc-ground'
import { bodyClear } from '../src/game/player'
import { Block, Item } from '../src/world/block-ids'
import { CARDINALS } from '../src/world/water-level'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import marshGasBell, { BELL_AXIS } from '../src/world/prefabs/island/definitions/expeditions/marsh-gas-bell'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { inDisc, onOutline } from '../src/world/prefabs/island/parts/marsh-gas-bell/plan'
import { World } from '../src/world/world'
import { accessStart, center, prefabReader, tour } from './support/prefab-tour'

/** Waypoints in the frame of the works, whose axis is the bell's. */
const inWorks = (stops: readonly Vec3[]) => stops.map(([x, y, z]): Vec3 => [x, y, z + BELL_AXIS])
const toBed: Vec3[] = [[0, 1, 17], [-5, 1, 17], [-5, 1, 12], [-7, 1, 12], [-5, 1, 12], [-5, 1, 17], [0, 1, 17]]
const toChest: Vec3[] = [[0, 1, 15], [1, 1, 14], [0, 1, 14], [0, 3, 10], [0, 3, 8], [0, 3, 5], [3, 3, 4], [5, 3, 1], [5, 3, -2], [2, 3, -4], [0, 3, -4]]
const toWater: Vec3[] = [[-3, 3, 8], [-5, 3, 7], [-7, 3, 5], [-8, 3, 1]]
const turns = [[7, 1, 10], [7, 2, 12], [5, 3, 12], [5, 4, 10]] as const
const toRing: Vec3[] = [[4, 3, 8], [5, 3, 8], [5, 3, 10],
  ...[3, 7, 11, 15].flatMap(floor => turns.map(([x, y, z]): Vec3 => [x, floor + y, z])), [5, 19, 8], [3, 19, 8], [0, 19, 9]]

function build(seed: number, ground: number) {
  return new IslandPrefab(marshGasBell, [6, 70, 1], seed, prefabPalette('leuchtmoor', marshGasBell, seed), () => ground,
    undefined, seed % 4)
}

test('rings are round to the block and their rails run edge to edge', () => {
  for (const radius of [6, 7, 10]) for (let x = -radius; x <= radius; x++) for (let z = -radius; z <= radius; z++) {
    expect(inDisc(radius, x, z)).toBe(inDisc(radius, z, x))
    if (!onOutline(radius, x, z)) continue
    expect(CARDINALS.filter(([dx, dz]) => onOutline(radius, x + dx, z + dz)).length, `${radius}: ${x}/${z}`).toBeGreaterThanOrEqual(2)
  }
})

test('every seed leads from the approach to the berry bed, the chest in the bell, the walk and the ring on top', () => {
  expect(islandPrefabCatalog.regionalFor('leuchtmoor')).toContain(marshGasBell)
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 16; seed++) for (const drop of [1, 5]) {
    const ground = 70 - drop
    const p = build(seed, ground)
    for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
    expect(p.accessPoints).toHaveLength(1)
    expect(p.chests).toHaveLength(1)
    const read = prefabReader(p, ground)
    const start = accessStart(p)
    expect(bodyClear(center(start), read)).toBe(true)
    const route = [...toBed, ...toChest, ...toChest.slice(4, -1).reverse(), ...toWater, ...[...toWater].reverse(), [0, 3, 8] as Vec3, ...toRing]
    expect(tour(p, read, start, inWorks(route)), `seed ${seed}, drop ${drop}`).toBe('angekommen')
    // Each place of work is a stop of the tour above and leaves a resident room to stand.
    const stops = inWorks(route).map(stop => center(p.world(...stop)).join())
    expect(p.workspots.map(spot => spot.chore).sort()).toEqual(['harvest', 'sweep', 'watch', 'water'])
    for (const { at } of p.workspots) {
      expect(stops).toContain(at.join())
      expect(safeStand(read, at)).toBe(true)
    }
    for (const role of marshGasBell.residents!) {
      expect(p.workspots.filter(spot => npcRoles[role].chores.includes(spot.chore)).length, role).toBeGreaterThanOrEqual(2)
    }
  }
  expect(seen.get('Füllstand')?.size).toBe(3)
  expect(seen.get('Glockenblech')?.size).toBe(3)
  expect(seen.get('Gerüst')?.size).toBe(2)
}, 60_000)

test('a generated bog island keeps the water in the basin and the bell in its frame', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 12 && !p; i++) {
    world = new World('marsh-gas-bell', `leuchtmoor:Moorlichtglocke ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'leuchtmoor')
    p = world.terrain.prefabs.find(site => site.design === marshGasBell)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ) - 1; cz <= chunkOf(p!.maxZ) + 1; cz++) {
    for (let cx = chunkOf(p!.minX) - 1; cx <= chunkOf(p!.maxX) + 1; cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  const overview = [...p!.overview()]
  for (const [[x, y, z], id] of overview) expect(world!.read(x, y, z)).toBe(id)
  expect(world!.chests.read(p!.chests[0].at).count(Item.Glass)).toBe(6)

  // Disturb every body of water and every block once, then let the island settle.
  const water = overview.filter(([, id]) => id === Block.Water)
  expect(water.length).toBeGreaterThan(200)
  for (const [cell] of water) world!.water.wake(...cell)
  for (const [cell] of overview) world!.gravity.wake(...cell)
  for (let step = 0; step < 20 / SIMULATION_STEP; step++) {
    world!.water.advance(SIMULATION_STEP)
    world!.gravity.advance(SIMULATION_STEP)
  }
  for (const [[x, y, z], id] of overview) expect(world!.voxelAt(x, y, z), [x, y, z].join()).toBe(id)
}, 120_000)
