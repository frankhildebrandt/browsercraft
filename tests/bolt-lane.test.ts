import { expect, test } from 'vitest'
import { findPath } from '../src/game/npcs/npc-path'
import { findStand } from '../src/game/npcs/npc-ground'
import { walkRadius } from '../src/game/npcs/npc-home'
import { npcSettlements } from '../src/game/npcs/npc-sites'
import { planNpcs } from '../src/game/npcs/npc-census'
import { bodyClear } from '../src/game/player'
import { Block, Item } from '../src/world/block-ids'
import { doorId, doorStates } from '../src/world/construction'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import boltLane from '../src/world/prefabs/island/definitions/expeditions/bolt-lane'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { CHAMBERS, DEPTH, HALF, LOWER, ROWS, SLOT, STAIR, UPPER, fitHill, type Terrace } from '../src/world/prefabs/island/parts/bolt-lane/plan'
import { regionalBlockIds } from '../src/world/regional-block-ids'
import { World } from '../src/world/world'
import { accessStart, center, tour } from './support/prefab-tour'

const BASE = 100

/** A hillside that climbs towards the local +Z of each rotation. `fall` is the drop per block. */
function hillside(fall: number, rotation: number) {
  const [ux, uz] = [[0, 1], [-1, 0], [0, -1], [1, 0]][rotation]
  return (x: number, z: number) => {
    const uphill = x * ux + z * uz
    return BASE - 1 + Math.min(0, Math.floor((uphill - 13) * fall))
  }
}

function build(seed: number, fall: number, rotation: number) {
  const ground = hillside(fall, rotation)
  const p = new IslandPrefab(boltLane, [0, BASE, 0], seed, prefabPalette('kreidebruch', boltLane, seed), ground, undefined, rotation)
  const { meadow, open } = fitHill(p)
  const side = p.configuration.get('Treppenseite') === 'Ost' ? 1 : -1
  const local = ([x, y, z]: Vec3): Vec3 => [side * x, meadow + y, z]
  const read = (x: number, y: number, z: number) => p.writtenBlock([x, y, z]) ?? (y <= ground(x, z) ? Block.Stone : Block.Air)
  const at = (...cell: Vec3) => read(...p.world(...local(cell)))
  /** The world as a visitor leaves it who opens every door on the way. */
  const opened = (x: number, y: number, z: number) => {
    const id = read(x, y, z), door = doorStates[id]
    return door ? doorId(door.kind, door.facing, true, door.upper) : id
  }
  return { p, open, local, read, opened, at }
}

/** Into the chamber behind door `x`, one step further and back out to the lane. */
const visit = ({ floor, face }: Terrace, x: number): Vec3[] =>
  [[x, floor + 1, face - 2], [x, floor + 1, face + 2], [x, floor + 1, face - 2]]
const real = (terrace: Terrace) => terrace.doors.filter(door => door.leaf)

const { west } = SLOT
const route: Vec3[] = [
  [0, 1, 9], [west, 1, 9], [west, 1, SLOT.top + 1], [west, -4, 0],
  ...real(UPPER).map(door => door.x).sort((a, b) => b - a).flatMap(x => visit(UPPER, x)),
  [STAIR.landing, -4, 0], [STAIR.landing, -4, STAIR.back], [STAIR.last + 1, -9, STAIR.back],
  ...real(LOWER).flatMap(door => visit(LOWER, door.x)).slice(0, -1),
  [CHAMBERS.bolts.east - 1, -9, LOWER.face + 2], [CHAMBERS.bolts.east - 1, -9, LOWER.face + DEPTH],
]

test('six doors open into chambers sealed by rock and four are only painted on it', () => {
  for (let seed = 0; seed < 6; seed++) {
    const { at } = build(seed, .6, seed % 4)
    for (const terrace of [UPPER, LOWER]) for (const { x, leaf } of terrace.doors) {
      const behind = at(x, terrace.floor + 1, terrace.face + 1)
      if (leaf) {
        expect(doorStates[at(x, terrace.floor + 1, terrace.face)]).toMatchObject({ upper: false, open: leaf === 'ajar' })
        expect(doorStates[at(x, terrace.floor + 2, terrace.face)]).toMatchObject({ upper: true, open: leaf === 'ajar' })
        expect(behind).toBe(Block.Air)
      } else {
        expect(at(x, terrace.floor + 1, terrace.face)).toBe(Block.OxbloodPanel)
        expect(at(x - 1, terrace.floor + 1, terrace.face)).toBe(regionalBlockIds.kreidebruch)
        expect([Block.Chalk, Block.Brick]).toContain(behind)
      }
    }
    expect([...UPPER.doors, ...LOWER.doors].filter(door => door.leaf)).toHaveLength(6)
    const rooms = [[UPPER, 'watch'], [UPPER, 'chalk'], [UPPER, 'dovecote'], [LOWER, 'bakery'], [LOWER, 'cellar'], [LOWER, 'bolts']] as const
    for (const [{ floor, face }, name] of rooms) {
      for (let x = CHAMBERS[name].west; x <= CHAMBERS[name].east; x++) for (let z = face + 1; z <= face + DEPTH; z++) {
        const roof = at(x, floor + 4, z)
        expect([Block.Chalk, Block.Brick, Block.HempBridgeHanger], `${name} ${x}/${z}`).toContain(roof)
        expect(at(x, floor, z), `${name} ${x}/${z}`).not.toBe(Block.Air)
      }
    }
  }
})

test('both lanes and all six chambers can be walked from the meadow to the chest on moderate and steep slopes', () => {
  const seen = new Map<string, Set<string | number>>()
  for (let seed = 0; seed < 12; seed++) for (let rotation = 0; rotation < 4; rotation++) {
    const fall = [.35, .6, .9][seed % 3]
    const { p, open, opened, local } = build(seed, fall, rotation)
    const label = `seed ${seed}, Drehung ${rotation}, Gefälle ${fall}`
    for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
    expect(open, label).toBe(true)
    expect(p.accessPoints, label).toHaveLength(1)
    expect(p.chests, label).toHaveLength(1)
    expect(p.workspots.map(spot => spot.chore).sort(), label).toEqual(['stock', 'stock', 'stoke', 'sweep', 'watch'])
    const start = accessStart(p)
    expect(bodyClear(center(start), opened), label).toBe(true)
    expect(tour(p, opened, start, route.map(local)), label).toBe('angekommen')
  }
  expect(seen.get('Türfassung')).toEqual(new Set(['Zeder', 'Feuerstein', 'Ziegel']))
  expect(seen.get('Treppenseite')).toEqual(new Set(['Ost', 'West']))
  expect(seen.get('Dachzeichen')).toEqual(new Set(['Glockentürmchen', 'Hoher Backschlot']))
}, 120_000)

test('the doors stay in view above moderate and steep ground, and level ground gets no lane', () => {
  for (const fall of [.35, .6, .9]) for (let rotation = 0; rotation < 4; rotation++) {
    const { at } = build(rotation, fall, rotation)
    // Between the eaves of the lower awning and the dry stone wall, a visitor below sees at least the upper half of a door.
    for (let x = 1 - HALF; x < HALF; x++) for (let z = ROWS.parapet - 12; z <= ROWS.parapet; z++) {
      for (const y of [LOWER.floor + 3, UPPER.floor + 2]) expect(at(x, y, z), `${x}/${y}/${z} bei Gefälle ${fall}`).toBe(Block.Air)
    }
  }
  for (const fall of [0, .1]) {
    const { p, open } = build(3, fall, 1)
    expect(open).toBe(false)
    expect(p.accessPoints).toHaveLength(0)
  }
})

test('a generated chalk island cuts the lane where overview and chunks agree, stocks the chest and lets the residents reach their work', () => {
  expect(islandPrefabCatalog.regionalFor('kreidebruch')).toContain(boltLane)
  let world: World | undefined, p: IslandPrefab | undefined, seed = ''
  for (let i = 0; i < 16 && !p; i++) {
    seed = `kreidebruch:Riegelgasse ${i}~reich`
    world = new World('bolt-lane', seed, [], undefined, true, undefined, 768, 'oval', 'kreidebruch')
    p = world.terrain.prefabs.find(site => site.design === boltLane)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ) - 1; cz <= chunkOf(p!.maxZ) + 1; cz++) {
    for (let cx = chunkOf(p!.minX) - 1; cx <= chunkOf(p!.maxX) + 1; cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  for (const [[x, y, z], id] of p!.overview()) expect(world!.read(x, y, z)).toBe(id)
  // Wild plants and trees of the old slope are gone from both lanes.
  const { meadow } = fitHill(p!)
  for (let x = 1 - HALF; x < HALF; x++) for (const [y, z] of [[-4, 0], [-3, 0], [-9, -5], [-8, -5], [-8, -6]]) {
    if (z === STAIR.cheek && Math.abs(x) >= Math.abs(STAIR.last)) continue
    expect(world!.read(...p!.world(x, meadow + y, z)), `${x}/${y}/${z}`).toBe(Block.Air)
  }
  const chest = world!.chests.read(p!.chests[0].at)
  expect([Block.Chalk, Item.TinIngot, Item.Opal, Item.OatCakes].map(id => chest.count(id))).toEqual([8, 2, 1, 2])
  const read = (x: number, y: number, z: number) => world!.read(x, y, z)
  const residents = planNpcs(seed, 'kreidebruch', npcSettlements(world!.terrain).filter(({ name }) => name === boltLane.name))
  expect(residents.map(({ role }) => role).sort()).toEqual(['baker', 'warden'])
  for (const npc of residents) {
    const home = findStand(read, npc.anchor)!
    expect(home, npc.role).toBeDefined()
    for (const { chore, at } of npc.workspots) {
      expect(findPath(read, home, at, { center: home, radius: walkRadius(npc) }), `${npc.role} ${chore}`).toBeDefined()
    }
  }
}, 120_000)
