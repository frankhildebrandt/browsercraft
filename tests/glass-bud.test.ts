import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { npcRoles } from '../src/game/npcs/npc-roles'
import { safeStand } from '../src/game/npcs/npc-ground'
import { bodyClear } from '../src/game/player'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import glassBud, { DOME_AXIS } from '../src/world/prefabs/island/definitions/expeditions/glass-bud'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { HOUSE, WELL, insideOctagon } from '../src/world/prefabs/island/parts/glass-bud/plan'
import { World } from '../src/world/world'
import { accessStart, center, tour } from './support/prefab-tour'

/** Waypoints in the frame of the house, whose axis is the dome's. */
const inHouse = (stops: readonly Vec3[]) => stops.map(([x, y, z]): Vec3 => [x, y, z + DOME_AXIS])
const route: Vec3[] = [
  // Up the right flight, through the drum and down the right inner stair to rock, desk, chest and scale.
  [0, 1, 14], [5, 1, 13], [5, 5, 8], [0, 5, 8], [0, 5, 4], [2, 5, 3], [4, 5, 2], [4, 5, -4], [2, 5, -5], [2, 1, 0],
  [4, 1, 1], [4, 1, -3], [3, 1, 1], [3, 1, 4], [-3, 1, 4], [-3, 1, 1], [-6, 1, 0],
  // Up the left inner stair, out over the terrace and down the left flight, then in at ground level and out again.
  [-3, 1, 1], [-2, 1, 0], [-2, 5, -5], [-4, 5, -4], [-4, 5, 2], [-2, 5, 3], [0, 5, 4], [0, 5, 8], [-5, 5, 8], [-5, 1, 13],
  [0, 1, 13], [0, 1, 4], [0, 1, 14],
]

type Ground = (x: number, z: number) => number

function build(seed: number, ground: Ground) {
  return new IslandPrefab(glassBud, [6, 70, 1], seed, prefabPalette('kristallhochland', glassBud, seed), ground, undefined, seed % 4)
}

const reader = (p: IslandPrefab, ground: Ground) => (x: number, y: number, z: number) =>
  p.writtenBlock([x, y, z]) ?? (y <= ground(x, z) ? Block.Stone : Block.Air)

function expectVisit(p: IslandPrefab, ground: Ground, label: string) {
  expect(p.accessPoints).toHaveLength(1)
  expect(p.chests).toHaveLength(1)
  const read = reader(p, ground), start = accessStart(p)
  expect(bodyClear(center(start), read), label).toBe(true)
  expect(tour(p, read, start, inHouse(route)), label).toBe('angekommen')
  // Each place of work is a stop of the tour above and leaves a resident room to stand.
  const stops = inHouse(route).map(stop => center(p.world(...stop)).join())
  expect(p.workspots.map(spot => spot.chore).sort()).toEqual(['mine', 'stock', 'study'])
  for (const { at } of p.workspots) {
    expect(stops).toContain(at.join())
    expect(safeStand(read, at)).toBe(true)
  }
  for (const role of glassBud.residents!) {
    expect(p.workspots.some(spot => npcRoles[role].chores.includes(spot.chore)), role).toBe(true)
  }
}

test('every seed leads over both flights, through the hall and down to the basin, on flat and on stepped ground', () => {
  expect(islandPrefabCatalog.regionalFor('kristallhochland')).toContain(glassBud)
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 16; seed++) for (const drop of [1, 5]) {
    const ground = () => 70 - drop
    const p = build(seed, ground)
    for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
    expectVisit(p, ground, `seed ${seed}, drop ${drop}`)
  }
  expect(seen.get('Kuppelglas')?.size).toBe(3)
  expect(seen.get('Kuppelform')?.size).toBe(2)
  expect(seen.get('Rippen')?.size).toBe(3)
}, 60_000)

test('on a slope the plinth reaches the ground all around and the house stays open to visitors', () => {
  // Mountain sites turn the front uphill, so the ground falls to either side or to the back.
  for (let seed = 0; seed < 4; seed++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, -1]]) {
    const flat = build(seed, () => 69), [ox, , oz] = flat.world(0, 0, 0), [tx, , tz] = flat.world(dx, 0, dz)
    const sx = tx - ox, sz = tz - oz
    // One block down for every two, from the uphill edge of the house.
    const ground: Ground = (x, z) => 69 - Math.max(0, Math.floor(((x - 6) * sx + (z - 1) * sz + 12) / 2))
    const p = build(seed, ground)
    expectVisit(p, ground, `seed ${seed}, slope ${dx}/${dz}`)
    const read = reader(p, ground)
    for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) {
      if (Math.hypot(x, z) >= HOUSE.plinth + .5) continue
      const [wx, , wz] = p.world(x, 0, z + DOME_AXIS)
      for (let y = ground(wx, wz) + 1; y < 69; y++) expect(read(wx, y, wz), [wx, y, wz].join()).not.toBe(Block.Air)
    }
  }
}, 60_000)

test('the dome is closed over every column of the hall and its upright panes face outwards', () => {
  const glass = new Set([Block.RootVioletGlass, Block.RootAmberGlass, Block.RootGreenGlass].flatMap(id => [id, id + 1]))
  for (let seed = 0; seed < 16; seed++) {
    const p = build(seed, () => 69)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z + DOME_AXIS)) ?? Block.Air
    const top = glassBud.profile.height
    let panes = 0, threads = 0
    for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) {
      if (insideOctagon(HOUSE.drum, x, z)) {
        expect(Array.from({ length: top - HOUSE.dome + 1 }, (_, row) => at(x, HOUSE.dome + row, z)).some(id => id !== Block.Air && id !== Block.HempBridgeHanger), `${seed}: ${x}/${z}`).toBe(true)
      }
      for (let y = HOUSE.dome; y <= top; y++) {
        const id = at(x, y, z)
        if (glass.has(id)) {
          // The even state faces the world's z axis, the odd one its x axis.
          const [ax, , az] = p.world(0, 0, 0), [bx, , bz] = p.world(Number(Math.abs(x) > Math.abs(z)), 0, Number(Math.abs(x) <= Math.abs(z)))
          expect(id % 2, `${seed}: ${x}/${y}/${z}`).toBe(Number(bx !== ax && bz === az))
          panes++
        }
        if (id !== Block.HempBridgeHanger || at(x, y + 1, z) === id) continue
        threads++
        expect(at(x, y + 1, z), `thread at ${x}/${z}`).not.toBe(Block.Air)
      }
    }
    expect(panes).toBeGreaterThan(100)
    expect(threads).toBe(12)
  }
})

test('the recesses and the cascade leave no hole in the plinth', () => {
  const p = build(0, () => 69)
  const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z + DOME_AXIS)) ?? Block.Air
  const open = (x: number, y: number, z: number) => !blocks[at(x, y, z)]?.solid
  const reached = new Set<string>(), queue: Vec3[] = [[0, 1, 4]]
  // Spread through the closed room. Only the doorway in front and the opening above may lead out of it.
  for (const [x, y, z] of queue) {
    const key = [x, y, z].join()
    if (reached.has(key) || !open(x, y, z) || y >= HOUSE.hall || (z > HOUSE.room && Math.abs(x) <= 1)) continue
    reached.add(key)
    expect(Math.hypot(x, z), key).toBeLessThan(HOUSE.plinth - .5)
    queue.push([x + 1, y, z], [x - 1, y, z], [x, y + 1, z], [x, y - 1, z], [x, y, z + 1], [x, y, z - 1])
  }
  expect(reached.size).toBeGreaterThan(200)
  expect(at(0, HOUSE.hall, WELL.back + 1)).not.toBe(Block.MarbleTiles)
})

test('a generated crystal island keeps the meltwater on its steps and every stone on its thread', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 12 && !p; i++) {
    world = new World('glass-bud', `kristallhochland:Glashaus ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'kristallhochland')
    p = world.terrain.prefabs.find(site => site.design === glassBud)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ) - 1; cz <= chunkOf(p!.maxZ) + 1; cz++) {
    for (let cx = chunkOf(p!.minX) - 1; cx <= chunkOf(p!.maxX) + 1; cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  const overview = [...p!.overview()]
  for (const [[x, y, z], id] of overview) expect(world!.read(x, y, z)).toBe(id)
  expect(world!.chests.read(p!.chests[0].at).count(Item.Crystal)).toBe(3)

  // Disturb every body of water and every block once, then let the island settle.
  const water = overview.filter(([, id]) => id === Block.Water)
  expect(water.length).toBe(9 + HOUSE.hall)
  for (const [cell] of water) world!.water.wake(...cell)
  for (const [cell] of overview) world!.gravity.wake(...cell)
  for (let step = 0; step < 20 / SIMULATION_STEP; step++) {
    world!.water.advance(SIMULATION_STEP)
    world!.gravity.advance(SIMULATION_STEP)
  }
  for (const [[x, y, z], id] of overview) expect(world!.voxelAt(x, y, z), [x, y, z].join()).toBe(id)
}, 120_000)
