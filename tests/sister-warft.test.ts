import { expect, test } from 'vitest'
import { isSolid } from '../src/blocks/catalog'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { safeStand } from '../src/game/npcs/npc-ground'
import { bodyClear } from '../src/game/player'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import sisterWarft from '../src/world/prefabs/island/definitions/expeditions/sister-warft'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { LONGHOUSE } from '../src/world/prefabs/island/parts/sister-warft/longhouse'
import { WARFT, YARD, inPond, moundRing } from '../src/world/prefabs/island/parts/sister-warft/mound'
import { REFUGE } from '../src/world/prefabs/island/parts/sister-warft/storehouse'
import { World } from '../src/world/world'
import { accessStart, center, tour } from './support/prefab-tour'

const build = (seed: number, rotation: number, ground: (x: number, z: number) => number) =>
  new IslandPrefab(sisterWarft, [6, 70, 1], seed, prefabPalette('schlamm', sisterWarft, seed), ground, undefined, rotation)
const refugeSide = (p: IslandPrefab) => p.configuration.get('Fluchtspeicher') === 'Rechts vom Fething' ? 1 : -1
const reader = (p: IslandPrefab, ground: (x: number, z: number) => number) =>
  (x: number, y: number, z: number) => p.writtenBlock([x, y, z]) ?? (y <= ground(x, z) ? Block.Mud : Block.Air)

/** Level marsh at two depths below the warft, and a marsh falling away to the east. */
const marshes = [() => 69, () => 65, (x: number) => 69 - Math.max(0, Math.min(4, Math.floor((x - 6) / 5)))]

test('the mound slopes evenly and its pond is sealed on every side and below', () => {
  for (let x = 0; x < 18; x++) for (const z of [0, 5, 9]) {
    const here = moundRing(x, z), out = moundRing(x + 1, z)
    if (here !== undefined && out !== undefined) expect(out - here).toBeLessThanOrEqual(1)
  }
  for (let rotation = 0; rotation < 4; rotation++) {
    const p = build(rotation, rotation, marshes[1])
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z)) ?? Block.Air
    let cells = 0
    for (let x = -12; x <= 12; x++) for (let z = -10; z <= 10; z++) for (let y = 0; y <= WARFT.top; y++) {
      if (at(x, y, z) !== Block.Water) continue
      if (inPond(x, z)) cells++
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]) {
        const next = at(x + dx, y + dy, z + dz)
        expect(next === Block.Water || isSolid(next), `${[x, y, z]}`).toBe(true)
      }
    }
    expect(cells).toBeGreaterThan(40)
  }
})

test('both reed roofs close over every column of their rooms', () => {
  const p = build(3, 1, marshes[0])
  const covered = (x: number, z: number, from: number) => {
    for (let y = from; y < from + 8; y++) if (isSolid(p.writtenBlock(p.world(x, y, z)) ?? Block.Air)) return true
    return false
  }
  const { x0, x1, back, front, beams } = LONGHOUSE
  for (let x = x0; x <= x1; x++) for (let z = back; z <= front; z++) expect(covered(x, z, beams + 1), `${[x, z]}`).toBe(true)
  const cottage = -refugeSide(p) * 9
  for (let x = cottage - 3; x <= cottage + 3; x++) for (let z = 2; z <= 8; z++) expect(covered(x, z, YARD + 3), `${[x, z]}`).toBe(true)
})

test('every seed leads up the warft, through all three houses and into the refuge above the flood', () => {
  expect(islandPrefabCatalog.regionalFor('schlamm')).toContain(sisterWarft)
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 16; seed++) for (const ground of marshes) {
    const p = build(seed, seed % 4, ground)
    for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
    expect(p.accessPoints).toHaveLength(1)
    expect(p.chests).toHaveLength(1)
    expect(p.workspots.map(spot => spot.chore).sort()).toEqual(['hammer', 'harvest', 'sweep', 'water', 'water'])
    const read = reader(p, ground)
    for (const { at, chore } of p.workspots) expect(safeStand(read, at), `${chore}, seed ${seed}`).toBe(true)
    const start = accessStart(p)
    expect(bodyClear(center(start), read)).toBe(true)
    const r = refugeSide(p), refuge = REFUGE.floor + 1
    const route: Vec3[] = [[0, YARD, 11], [0, YARD, 8], [-r * 4, YARD, 7], [-r * 4, YARD, 5], [-r * 8, YARD, 5], [-r * 4, YARD, 5],
      [-r * 4, YARD, 0], [0, YARD, 0], [0, YARD, -5], [-5, YARD, -5], [0, YARD, -5], [6, YARD, -5], [0, YARD, -5], [0, YARD, 0],
      [r * 4, YARD, 0], [r * 4, YARD, 8], [r * 6, YARD, 10], [r * 6, refuge, 3], [r * 8, refuge, 3], [r * 9, refuge, 4]]
    expect(tour(p, read, start, route), `seed ${seed}`).toBe('angekommen')
    expect(tour(p, read, p.world(6, YARD, -6), [[4, REFUGE.floor - 1, -6], [-5, REFUGE.floor - 1, -5]]), `Heuboden, seed ${seed}`).toBe('angekommen')
  }
  expect(seen.get('Mauerwerk')?.size).toBe(3)
  expect(seen.get('Warftfuß')?.size).toBe(3)
  expect(seen.get('Fluchtspeicher')?.size).toBe(2)
}, 60_000)

test('a generated marsh island raises the warft, keeps its pond full and stocks the refuge', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 12 && !p; i++) {
    world = new World('sister-warft', `schlamm:Schwesternwarft ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'schlamm')
    p = world.terrain.prefabs.find(site => site.design === sisterWarft)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ - 1); cz <= chunkOf(p!.maxZ + 1); cz++) {
    for (let cx = chunkOf(p!.minX - 1); cx <= chunkOf(p!.maxX + 1); cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  const water: Vec3[] = []
  for (const [[x, y, z], id] of p!.overview()) {
    expect(world!.read(x, y, z)).toBe(id)
    if (id === Block.Water) water.push([x, y, z])
  }
  expect(water.length).toBeGreaterThan(40)
  for (const cell of water) world!.water.wake(...cell)
  let moved = false
  for (let time = 0; time < 20; time += SIMULATION_STEP) moved = world!.water.advance(SIMULATION_STEP) || moved
  expect(moved).toBe(false)
  for (const [x, y, z] of water) expect(world!.read(x, y, z)).toBe(Block.Water)
  const chest = world!.chests.read(p!.chests[0].at)
  expect(chest.count(Item.OatCakes)).toBe(3)
  expect(chest.count(p!.palette.food.item)).toBe(4)
}, 120_000)
