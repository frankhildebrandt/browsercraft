import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { METRO_CLEARING_GENERATOR_VERSION, type Vec3 } from '../src/world/grid'
import { gradedSegments, openAir, railHeight } from '../src/world/metro/grades'
import { Terrain } from '../src/world/terrain'
import { terrainReader, walk } from './metro-walk'

test('the Appenzeller Heidenhaus trail remains walkable across the ring line approach', () => {
  const terrain = new Terrain('Gratfahrt', undefined, 3072, 'oval', 'alpen')
  const route = terrain.accessRoutes.find(route => route.name === 'Appenzeller Heidenhaus 3')!
  const crossing = route.path.filter(([x, , z]) => x === 134 && z >= -548 && z <= -542)
  expect(crossing).toHaveLength(7)
  const path = crossing.map(([x, y, z]): Vec3 => [x + .5, y + 1, z + .5])
  expect(walk(terrainReader(terrain), path)[1]).toBeCloseTo(path.at(-1)![1])
}, 30000)

test('the Auengleis harbor approach stays clear of exposed railway decks', () => {
  const terrain = new Terrain('Auengleis15~wild', undefined, 512, 'oval', 'urban')
  const { lines, dockPath } = terrain.metro!.network
  expect(dockPath?.length).toBeGreaterThan(0)
  for (const line of lines) for (const [i, to] of line.track.slice(1).entries()) {
    for (const { from: [x, z], to: [tx, tz], y, exposed } of gradedSegments(line, line.track[i], to)) {
      if (!exposed) continue
      for (const { at: [px, py, pz] } of dockPath!) {
        if (px < Math.min(x, tx) - 2 || px > Math.max(x, tx) + 2 || pz < Math.min(z, tz) - 2 || pz > Math.max(z, tz) + 2) continue
        expect(y - py, `crossing at ${px}, ${pz}`).toBeGreaterThanOrEqual(6)
      }
    }
  }
})

test('the east-west railway crosses the Westhang station path on a walkable viaduct', () => {
  const terrain = new Terrain('Wanderfahrt3~reich', METRO_CLEARING_GENERATOR_VERSION, 3072, 'oval', 'alpen')
  const route = terrain.accessRoutes.find(route => route.name === 'U-Bahn · Westhang')!
  const line = terrain.metro!.network.lines.find(line => line.kind === 'east-west')!
  const x = -319, z = 264
  const crossing = route.path.filter(([px, , pz]) => px === x && pz >= 256 && pz <= 276)
  expect(crossing).toHaveLength(21)
  const read = terrainReader(terrain), rail = Math.round(railHeight(line, x, z))
  const trail = crossing.filter(([, , pz]) => Math.abs(pz - z) <= 2)
  expect(openAir(line, x, z)).toBe(true)
  expect(read(x, rail, z)).toBe(Block.MetroRailX)
  expect(rail - Math.max(...trail.map(([, y]) => y))).toBeGreaterThanOrEqual(6)
  const path = crossing.map(([px, y, pz]): Vec3 => [px + .5, y + 1, pz + .5])
  expect(walk(read, path)[1]).toBeCloseTo(path.at(-1)![1])
}, 30000)
