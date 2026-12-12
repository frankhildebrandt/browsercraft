import { expect, test } from 'vitest'
import { safeStand } from '../src/game/npcs/npc-ground'
import { bodyClear } from '../src/game/player'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import dragonKiln from '../src/world/prefabs/island/definitions/expeditions/dragon-kiln'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { planBays, terraceLevel, tread, YARD_DEPTH, type Bay } from '../src/world/prefabs/island/parts/dragon-kiln/plan'
import { AISLE, coverings, deckHeight, type Covering } from '../src/world/prefabs/island/parts/dragon-kiln/shelter'
import { World } from '../src/world/world'
import { accessStart, center, tour } from './support/prefab-tour'

/** Ground height below the base over the local columns of a site. */
type Relief = (x: number, z: number) => number
const reach = dragonKiln.profile.groundProbeReach
const slope = (fall: number, across = 0): Relief => (x, z) =>
  Math.round(-1 - Math.max(0, reach - z) * fall - Math.max(0, reach - Math.sign(across) * x) * Math.abs(across))
const reliefs: Readonly<Record<string, Relief>> = {
  eben: () => -1, 'eben, tief gelegen': () => -4, sanft: slope(.15), 'nach den Vorbildern': slope(.25), steil: slope(.39),
  'quer nach Westen': slope(.2, .12), 'quer nach Osten': slope(.2, -.12),
  Abbruch: (_, z) => z > -4 ? -1 : -13, Mulde: (_, z) => -1 - Math.round(Math.min(10, Math.max(0, 12 - z))), Gegenhang: (_, z) => z > 4 ? -1 : z > -9 ? -8 : -2,
}

function build(seed: number, rotation: number, relief: Relief) {
  const at: Vec3 = [6, 70, 1]
  const surface = (x: number, z: number) => {
    const dx = x - at[0], dz = z - at[2]
    const [lx, lz] = [[dx, dz], [dz, -dx], [-dx, -dz], [-dz, dx]][rotation]
    return at[1] + relief(lx, lz)
  }
  const p = new IslandPrefab(dragonKiln, at, seed, prefabPalette('smaragdtal', dragonKiln, seed), surface, undefined, rotation)
  const level = terraceLevel(p)
  const bays = planBays({ ground: (x, z) => p.ground(x, z) - level }, Number(p.configuration.get('Kammern')))
  const read = (x: number, y: number, z: number) => p.writtenBlock([x, y, z]) ?? (y <= surface(x, z) ? Block.Stone : Block.Air)
  const local = (x: number, y: number, z: number) => read(...p.world(x, level + y, z))
  return { p, level, bays, read, local }
}

/** Into the throwing room and the rack, down the western aisle, through the mouth up to the chest, back down and up the east. */
function route(level: number, bays: readonly Bay[]): Vec3[] {
  const head = bays[bays.length - 1]
  const down = (x: number): Vec3[] => bays.map(bay => [x, bay.floor + 1, bay.z0])
  const yard: Vec3 = [0, head.floor + 1, head.z0 - 2]
  return ([
    [0, 1, 18], [-3, 1, 17], [-7, 1, 17], [-3, 1, 17], [3, 1, 14], [8, 1, 14], [7, 1, 15], [8, 1, 17], [7, 1, 14], [3, 1, 14], [0, 1, 16],
    [-3, 1, 15], [-4, 1, 11], ...down(-4), [-4, yard[1], yard[2]], yard, ...down(0).reverse(), [0, 1, bays[0].z1 - 1],
    ...down(0), yard, [3, yard[1], yard[2]], ...down(3).reverse(), [3, 1, 12],
  ] satisfies Vec3[]).map(([x, y, z]) => [x, level + y, z])
}

test('floors fall by one or two blocks per chamber on every slope and roofs lap without a gap', () => {
  for (const [name, relief] of Object.entries(reliefs)) for (const seed of [0, 1, 2, 3]) {
    const { p, bays, local } = build(seed, seed, relief)
    const [deck] = coverings[p.configuration.get('Schutzdach') as Covering]
    bays.slice(1).forEach((bay, i) => {
      const uphill = bays[i]
      expect(uphill.z0 - bay.z1).toBe(1)
      expect(uphill.floor - bay.floor, name).toBeGreaterThanOrEqual(1)
      expect(uphill.floor - bay.floor, name).toBeLessThanOrEqual(2)
      for (let x = -AISLE.eaves; x <= AISLE.eaves; x++) {
        // Full deck blocks, not the open wedges of the shingles, join both roofs in the lapped row.
        for (let y = deckHeight(x, bay.eaves); y <= deckHeight(x, uphill.eaves); y++) {
          expect(local(x, y, bay.z1), `${name}, Dach bei ${x}/${y}/${bay.z1}`).toBe(deck)
        }
        expect(local(x, deckHeight(x, uphill.eaves) + 1, bay.z1)).not.toBe(Block.Air)
      }
    })
    for (const bay of bays) for (let z = bay.z0; z <= bay.z1; z++) for (const x of [-4, -3, 0, 3, 4]) {
      const { y } = tread(bay, z)
      expect(local(x, y, z), `${name}, Boden ${x}/${z}`).not.toBe(Block.Air)
      for (let up = 1; up <= 2; up++) if (x < 4) {
        expect([Block.Air, Block.Chest], `${name}, Kopffreiheit ${x}/${z}`).toContain(local(x, y + up, z))
      }
    }
  }
})

test('the kiln is a closed tunnel whose only way out is the fire mouth', () => {
  for (const [name, relief] of Object.entries(reliefs)) for (const seed of [0, 1]) {
    const { bays, local } = build(seed, 0, relief)
    const head = bays[bays.length - 1]
    const queue: Vec3[] = [[0, 2, bays[0].z0 + 2]]
    const seen = new Set([queue[0].join()])
    const mouth = new Set<string>()
    for (let cell = queue.pop(); cell; cell = queue.pop()) {
      const [x, y, z] = cell
      if (z < head.z0) { mouth.add(`${x}/${y - head.floor}`); continue }
      expect(Math.abs(x) <= 1 && z <= bays[0].z1, `${name}: offen bei ${cell}`).toBe(true)
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const next: Vec3 = [x + dx, y + dy, z + dz]
        if (seen.has(next.join()) || ![Block.Air, Block.Campfire].includes(local(...next) as 0)) continue
        seen.add(next.join())
        queue.push(next)
      }
    }
    expect([...mouth].sort(), name).toEqual(['0/1', '0/2'])
  }
})

test('every slope and rotation can be walked down the aisle, up through the kiln to the chest and back', () => {
  expect(islandPrefabCatalog.regionalFor('smaragdtal')).toContain(dragonKiln)
  const seen = new Map<string, Set<string | number>>()
  let seed = 0
  for (const [name, relief] of Object.entries(reliefs)) for (let rotation = 0; rotation < 4; rotation++) {
    const { p, level, bays, read } = build(seed++, rotation, relief)
    const label = `${name}, Seed ${seed - 1}, Drehung ${rotation}`
    for (const [key, value] of p.configuration) seen.set(key, (seen.get(key) ?? new Set()).add(value))
    expect(p.accessPoints, label).toHaveLength(1)
    expect(p.chests, label).toHaveLength(1)
    expect(p.workspots.map(spot => spot.chore).sort(), label).toEqual(['hammer', 'stock', 'stoke', 'sweep', 'water'])
    for (const { at, chore } of p.workspots) expect(safeStand(read, at), `${label}, ${chore}`).toBe(true)
    const start = accessStart(p)
    expect(bodyClear(center(start), read), label).toBe(true)
    expect(tour(p, read, start, route(level, bays)), label).toBe('angekommen')
  }
  expect(seen.get('Ofenstein')?.size).toBe(3)
  expect(seen.get('Kammern')).toEqual(new Set([4, 5]))
  expect(seen.get('Schutzdach')?.size).toBe(2)
}, 60_000)

test('plinths, yard and sherd heap rest on the ground and the slip tub holds its water', () => {
  for (const [name, relief] of Object.entries(reliefs)) {
    const { p, bays, local, level } = build(5, 1, relief)
    const ground = (x: number, z: number) => p.ground(x, z) - level
    const supported = (x: number, floor: number, z: number) => {
      for (let y = ground(x, z) + 1; y <= floor; y++) expect(local(x, y, z), `${name}: hohl bei ${x}/${y}/${z}`).not.toBe(Block.Air)
    }
    for (const bay of bays) for (let z = bay.z0; z <= bay.z1; z++) for (let x = -5; x <= 5; x++) supported(x, bay.floor, z)
    const head = bays[bays.length - 1]
    for (let x = -7; x <= 7; x++) for (let z = head.z0 - YARD_DEPTH - 1; z < head.z0; z++) supported(x, head.floor, z)
    for (const x of [8, 9]) {
      expect(local(x, 1, 12)).toBe(Block.Water)
      expect(local(x, 0, 12)).not.toBe(Block.Air)
      for (const [ax, az] of [[x, 11], [x, 13], [7, 12], [10, 12]]) expect(local(ax, 1, az)).not.toBe(Block.Air)
    }
  }
})

test('a generated emerald valley places the kiln where its overview and chunks agree', () => {
  let world: World | undefined, p: IslandPrefab | undefined
  for (let i = 0; i < 12 && !p; i++) {
    world = new World('dragon-kiln', `smaragdtal:Stufenofen ${i}~reich`, [], undefined, true, undefined, 768, 'oval', 'smaragdtal')
    p = world.terrain.prefabs.find(site => site.design === dragonKiln)
  }
  expect(p).toBeDefined()
  for (let cz = chunkOf(p!.minZ); cz <= chunkOf(p!.maxZ); cz++) {
    for (let cx = chunkOf(p!.minX); cx <= chunkOf(p!.maxX); cx++) {
      world!.acceptData(cx, cz, world!.request(cx, cz).revision, world!.terrain.generate(cx, cz))
    }
  }
  for (const [[x, y, z], id] of p!.overview()) expect(world!.read(x, y, z)).toBe(id)
  expect(world!.chests.read(p!.chests[0].at).count(Item.Emerald)).toBe(1)
}, 90_000)
