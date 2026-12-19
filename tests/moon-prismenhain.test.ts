import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'
import { LUNAR_GRAVITY } from '../src/world/moon/gravity'
import { BULB, RING, nicheAt, radial } from '../src/world/moon/prefabs/prismenhain/eye-in-the-grove/plan'
import type { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { lunarSites, walkSites } from './support/lunar-site'
import { accessStart, tour } from './support/prefab-tour'

type Read = (x: number, y: number, z: number) => number

/** The visitor's place in front of a niche, three blocks closer to the prism. */
function beforeNiche(index: number): Vec3 {
  const { x, z } = nicheAt(index), angle = Math.atan2(x, z - 2)
  return [x - Math.round(Math.sin(angle) * 3), 1, z - Math.round(Math.cos(angle) * 3)]
}

test('the eye can be entered between the niches, and its stair climbs past the iris to the lens', () => {
  const niches = [2, 3, 2, 1, 0, -1, -2, -3].map(beforeNiche)
  expect(walkSites('prismenhain', 'mond-auge-im-hain', {
    Linse: [[0, 1, 12], ...niches, [-6, 1, -2], [0, 1, -3], [0, 15, -19], [0, 13, -22], [0, 15, -19], [4, 15, -18], [4, 15, -15], [0, 15, -13], [0, 15, -11]],
  })).toBeGreaterThan(3)
}, 60_000)

test('the lens shows from the far end of the avenue', () => {
  for (const { seed, site, read } of lunarSites('prismenhain', 'mond-auge-im-hain')) {
    const from = 54, to = RING.z + 2
    for (let z = from; z >= to; z--) {
      const y = Math.round(3 + (RING.y - 3) * (from - z) / (from - to))
      expect(read(...site.world(0, y, z)), `Selene-${seed}: ${y}, ${z}`).toBe(Block.Air)
    }
  }
}, 60_000)

test('the picture in the chamber is a whole earth of sea, land and two ice caps', () => {
  const [{ site, read }] = lunarSites('prismenhain', 'mond-auge-im-hain', 1)
  const tints = new Map<number, number>()
  for (let x = -4; x <= 4; x++) for (let y = RING.y - 4; y <= RING.y + 4; y++) {
    if (radial(x, y) > 4.6) continue
    const block = read(...site.world(x, y, BULB.z - 5))
    tints.set(block, (tints.get(block) ?? 0) + 1)
  }
  expect([...tints.keys()].sort()).toEqual([Block.Snow, Block.BlueCeramic, Block.GreenCeramic].sort())
  expect(tints.get(Block.Snow)).toBe(10)
})

test('the geode opens to the study, the loft and the bath', () => {
  expect(walkSites('prismenhain', 'mond-geodenhaus', {
    Haus: [[-6, 4, -3], [-3, 4, -4], [-3, 4, -8], [-11, 4, -2], [-11, 9, -9], [-3, 9, -9]], Bad: [[-2, 1, 4], [0, 1, 6], [7, 4, 6]],
  })).toBeGreaterThan(1)
}, 60_000)

/** Shortest walk on the floor of the maze, found in the finished blocks without knowing its plan. */
function shortest(site: IslandPrefab, read: Read, from: Vec3, to: Vec3) {
  const free = (x: number, z: number) => [1, 2].every(y => read(...site.world(x, y, z)) === Block.Air) &&
    read(...site.world(x, 0, z)) !== Block.Air
  const previous = new Map<string, Vec3 | undefined>([[from.join(), undefined]]), queue = [from]
  for (const [x, y, z] of queue) {
    for (const [nx, nz] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]]) {
      const next: Vec3 = [nx, y, nz]
      if (Math.abs(nx) > 14 || nz < -13 || nz > from[2] || previous.has(next.join()) || !free(nx, nz)) continue
      previous.set(next.join(), [x, y, z])
      queue.push(next)
    }
  }
  const path: Vec3[] = []
  for (let at: Vec3 | undefined = previous.has(to.join()) ? to : undefined; at; at = previous.get(at.join())) path.unshift(at)
  return path
}

test('each maze has its own way to the court, and a visitor can walk it', () => {
  const routes = new Set<string>()
  for (const { seed, site, read } of lunarSites('prismenhain', 'mond-spiegellabyrinth')) {
    const way = shortest(site, read, [0, 1, 23], [1, 1, 4])
    expect(way.length, `Selene-${seed}`).toBeGreaterThan(30)
    expect(tour(site, read, accessStart(site), way, LUNAR_GRAVITY), `Selene-${seed}`).toBe('angekommen')
    routes.add(way.join(';'))
  }
  expect(routes.size).toBe(6)
}, 60_000)

test('the lookout stair of the maze winds up to its platform', () => {
  const door: Vec3[] = [[0, 1, 19], [6, 1, 19]]
  const stair: Vec3[] = [[6, 2, 21], [10, 5, 21], [10, 8, 17], [6, 11, 17], [6, 14, 21], [9, 14, 21], [10, 14, 16]]
  expect(walkSites('prismenhain', 'mond-spiegellabyrinth', { Ausguck: [...door, ...stair] })).toBeGreaterThan(3)
}, 60_000)

test('every sounding prism lets visitors step between its bowls', () => {
  walkSites('prismenhain', 'mond-klangprisma', { Schalen: [[1, 1, 6], [1, 1, 4]] })
}, 60_000)
