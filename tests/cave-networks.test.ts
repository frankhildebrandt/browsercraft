import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import type { IslandBiome } from '../src/world/biomes'
import { Block } from '../src/world/block-ids'
import { DISTRICT, dryAbove } from '../src/world/caves/cave-hub'
import { ConnectedCaves } from '../src/world/caves/connected-caves'
import { trailKey } from '../src/world/graded-trail'
import { SIZE, type Vec3 } from '../src/world/grid'
import type { IslandWidth } from '../src/world/island-size'
import { seedHash } from '../src/world/noise'
import { Terrain } from '../src/world/terrain'
import { flood, terrainReader } from './helpers/terrain-reader'

const island = (biome: IslandBiome, seed: string, width: IslandWidth = 512) =>
  new Terrain(`${biome}:${seed}`, undefined, width, 'oval', biome)
const passable = (block: number) => !blocks[block]?.solid
const isLiquid = (block: number) => block === Block.Water || block === Block.Lava

test.each([['temperate', 'Schacht~reich'], ['rotbruch', 'Basaltschacht~normal'], ['mondseen', 'Quelltiefe~normal'],
  ['wueste', 'Karawane~normal']] as const)('no underground lake of %s:%s stands beside open air', (biome, seed) => {
  const terrain = island(biome, seed)
  const read = terrainReader(terrain)
  const spills: string[] = []
  const reach = 7 * SIZE
  for (let x = -reach + 1; x < reach - 1; x++) for (let z = -reach + 1; z < reach - 1; z++) {
    const roof = Math.min(terrain.surface(x, z) - 8, 120)
    for (let y = -290; y < roof; y++) {
      const liquid = read(x, y, z)
      if (!isLiquid(liquid)) continue
      const around = [read(x + 1, y, z), read(x - 1, y, z), read(x, y, z + 1), read(x, y, z - 1), read(x, y - 1, z)]
      if (around.some(block => block === Block.Air || (isLiquid(block) && block !== liquid))) spills.push([x, y, z].join())
    }
  }
  expect(spills).toEqual([])
}, 60_000)

test('signed entrances lead through branching passages into the main cavern and on into the depths', () => {
  const terrain = island('alpen', 'Gipfel~normal', 768)
  const read = terrainReader(terrain)
  const mouth = terrain.caveEntrances.find(({ kind }) => kind === 'cave')!
  const [x, y, z] = mouth.opening
  const underground = ([ax, ay, az]: Vec3) => ay < terrain.surface(ax, az) - 4 || Math.hypot(ax - x, az - z) < 16
  expect(flood([x, y + 1, z], at => at[1] <= y + 2 && underground(at) && passable(read(...at)),
    ([, depth]) => depth < -150, 1_500_000)).toBe(true)
}, 60_000)

test('neighboring districts are joined by dry galleries at both depths', () => {
  const terrain = island('alpen', 'Gipfel~normal', 768)
  const caves = new ConnectedCaves(terrain, seedHash('alpen:Gipfel~normal'))
  for (const depth of ['upper', 'deep'] as const) {
    const a = caves.hub(0, 0, depth)!, b = caves.hub(0, 1, depth)!
    expect(a.center[1]).toBeGreaterThanOrEqual(dryAbove(a))
    expect(Math.abs(b.center[2] - a.center[2])).toBeGreaterThan(DISTRICT / 2)
  }
})

test('open cracks can be walked out of and stay off buildings', () => {
  const terrain = island('alpen', 'Gipfel~normal', 768)
  const cuts = new Map(terrain.surveyedCuts())
  const rifts = terrain.caveEntrances.filter(({ kind }) => kind === 'rift')
  expect(rifts.length).toBeGreaterThan(1)
  for (const { opening: [ox, , oz] } of rifts) {
    const pending = [[ox, oz]], seen = new Set([trailKey(ox, oz)])
    let exits = 0
    for (const [x, z] of pending) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz, key = trailKey(nx, nz)
      const floor = cuts.get(key), reachable = cuts.get(trailKey(x, z))! + 1
      if (floor === undefined && terrain.surface(nx, nz) <= reachable) exits++
      if (floor === undefined || floor > reachable || seen.has(key)) continue
      seen.add(key)
      pending.push([nx, nz])
    }
    expect(exits).toBeGreaterThan(0)
    expect(pending.some(([x, z]) => terrain.surfacePrefabs.some(({ minX, maxX, minZ, maxZ }) =>
      x >= minX && x <= maxX && z >= minZ && z <= maxZ))).toBe(false)
  }
})

test('blue holes open the sea floor into flooded passages', () => {
  const terrain = island('wueste', 'Karawane~normal')
  const read = terrainReader(terrain)
  const hole = terrain.caveEntrances.find(({ kind }) => kind === 'blue-hole')!
  const [x, y, z] = hole.opening
  expect(terrain.surface(x, z)).toBeGreaterThan(y + 8)
  const start: Vec3 = [x, y + 1, z]
  expect(flood(start, at => read(...at) === Block.Water && at[1] < 30, ([cx, cy, cz]) => cy < terrain.surface(cx, cz) - 12 &&
    Math.hypot(cx - x, cz - z) > 24)).toBe(true)
})

test('rebuilding only the deep sections yields the same caves', () => {
  const terrain = island('rotbruch', 'Basaltschacht~normal')
  for (let cz = -4; cz <= 4; cz += 2) for (let cx = -4; cx <= 4; cx += 2) {
    const { data, sections, oceanFloor } = terrain.generateColumn(cx, cz)
    expect(terrain.generateSubsurface(cx, cz, data, oceanFloor ?? undefined)).toEqual(sections)
  }
})
