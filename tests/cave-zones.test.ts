import { expect, test } from 'vitest'
import { SceneWorld } from '../tools/scenes/scene-world'
import { blocks } from '../src/blocks/catalog'
import type { IslandBiome } from '../src/world/biomes'
import { Block } from '../src/world/block-ids'
import type { CaveHub } from '../src/world/caves/cave-hub'
import { ConnectedCaves } from '../src/world/caves/connected-caves'
import { caveZones, zoneOf, zoneRock } from '../src/world/caves/zones/cave-zone'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { flowingLava, LAVA_STRENGTH } from '../src/world/lava-level'
import { WATERLINE } from '../src/world/ocean'
import { Terrain } from '../src/world/terrain'
import { RIVER_WATER } from '../src/world/water-level'
import { flood, terrainReader } from './helpers/terrain-reader'

const STREAMING_LAVA = flowingLava(LAVA_STRENGTH)

function survey(biome: IslandBiome, seed: string) {
  const terrain = new Terrain(`${biome}:${seed}`, undefined, 768, 'oval', biome)
  return { terrain, caves: new ConnectedCaves(terrain, terrain.geology.seed), read: terrainReader(terrain) }
}

/** Count blocks in the box a main cavern can fill. */
function count(read: (x: number, y: number, z: number) => number, { center: [cx, , cz], floor }: CaveHub, wanted: number) {
  let found = 0
  for (let y = floor - 3; y < floor + 28; y++) for (let z = cz - 26; z <= cz + 26; z++) for (let x = cx - 26; x <= cx + 26; x++) {
    if (read(x, y, z) === wanted) found++
  }
  return found
}

test('high mountains hold several halls above each other, all of them below plenty of rock', () => {
  const { terrain, caves } = survey('alpen', 'Gipfel~normal')
  const halls = caves.mountainHalls(-1, -1)
  expect(halls.length).toBeGreaterThan(2)
  let below = -Infinity
  for (const { center: [x, y, z], floor, liquid } of halls) {
    expect(floor).toBeGreaterThan(WATERLINE)
    expect(terrain.surface(x, z)).toBeGreaterThan(y + 28)
    expect(y).toBeGreaterThan(below + 50)
    expect(liquid).toBeUndefined()
    below = y
  }
  expect(caves.mountainHalls(2, 1)).toEqual([])
})

test('a hall inside the mountain is reached on foot from the cavern below it', () => {
  const { caves, read } = survey('kristallhochland', 'a')
  const [hall] = caves.mountainHalls(0, 0), [x, y, z] = hall.center
  const passable = (at: Vec3) => !blocks[read(...at)]?.solid
  const standing = ([ax, ay, az]: Vec3) => passable([ax, ay, az]) && passable([ax, ay + 1, az]) && !passable([ax, ay - 1, az])
  const climbable = (at: Vec3) => standing(at) || (passable(at) && (standing([at[0], at[1] - 1, at[2]])))
  const { center: [fx, , fz], floor } = caves.hub(0, 0)!
  const start = Array.from({ length: 81 }, (_, i): Vec3 => [fx + i % 9 - 4, floor, fz + Math.floor(i / 9) - 4]).find(standing)!
  expect(flood(start, climbable, ([ax, ay, az]) => ay >= hall.floor && Math.hypot(ax - x, ay - y, az - z) < 12)).toBe(true)
}, 60_000)

test.each([
  ['kristallhochland', 'a', 'mountain', 'crystal', Block.LeyLight],
  ['alpen', 'Gipfel~normal', 'mountain', 'frost', Block.LitTidePrism],
  ['nebelkrone', 'a', 'upper', 'fungus', Block.SporeLantern],
  ['vulkan', 'a', 'upper', 'fossil', Block.MoonIvory],
  ['vulkan', 'a', 'upper', 'ember', Block.BasaltColumn],
  ['kristallhochland', 'a', 'upper', 'garden', Block.MossCobble],
] as const)('%s:%s shows a %s hall of the %s zone in its own rock', (biome, seed, depth, zone, landmark) => {
  const { caves, read } = survey(biome, seed)
  const districts = [[0, 0], [0, -1], [-1, 0], [1, 0], [0, 1]] as const
  const hubs = districts.flatMap(([tx, tz]) => [...depth === 'mountain' ? caves.mountainHalls(tx, tz) : [], caves.hub(tx, tz)])
  const hub = hubs.find(hub => hub?.depth === depth && hub.zone === zone)!
  expect(count(read, hub, zoneRock[zone].wall)).toBeGreaterThan(80)
  expect(count(read, hub, landmark)).toBeGreaterThan(3)
}, 60_000)

test('falls and giant shapes stay in place while nobody touches them, only a few loose crumbs drop', () => {
  for (const [center, stream] of [[[186, -223, 25], STREAMING_LAVA], [[-21, 39, -32], RIVER_WATER]] as const) {
    const [cx, cz] = [chunkOf(center[0]), chunkOf(center[2])]
    const scene = new SceneWorld({ x: [cx - 2, cx + 2], z: [cz - 2, cz + 2] },
      { seed: 'kristallhochland:a', biome: 'kristallhochland', width: 768, shape: 'oval' })
    const hall = () => {
      const cells: number[] = []
      for (let y = -8; y < 24; y++) for (let z = -22; z <= 22; z++) for (let x = -22; x <= 22; x++) {
        cells.push(scene.world.voxelAt(center[0] + x, center[1] + y, center[2] + z))
      }
      return cells
    }
    const before = hall()
    expect(before.filter(id => id === stream).length).toBeGreaterThan(40)
    scene.advance(120)
    const after = hall()
    expect(after.filter(id => id === stream).length).toBe(before.filter(id => id === stream).length)
    const crumbs = after.filter((id, i) => id !== before[i]).length
    expect(crumbs).toBeLessThan(16)
  }
}, 60_000)

test('nothing green or frozen borders a lava lake', () => {
  for (let roll = 0; roll < 1; roll += .01) {
    expect(['ember', 'crystal', 'fossil']).toContain(zoneOf('alpen', true, roll))
    expect(caveZones).toContain(zoneOf('regenwald', false, roll))
  }
})

test('rebuilding only the deep sections keeps every zone', () => {
  for (const [biome, seed] of [['vulkan', 'a'], ['alpen', 'Gipfel~normal'], ['nebelkrone', 'a']] as const) {
    const { terrain } = survey(biome, seed)
    for (let cz = -10; cz <= 10; cz += 4) for (let cx = -10; cx <= 10; cx += 4) {
      const { data, sections, oceanFloor } = terrain.generateColumn(cx, cz)
      expect(terrain.generateSubsurface(cx, cz, data, oceanFloor ?? undefined)).toEqual(sections)
    }
  }
}, 60_000)
