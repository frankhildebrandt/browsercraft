import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'
import { line } from '../src/world/moon/prefabs/drawing/line'
import { LAKE, SHELF } from '../src/world/moon/prefabs/eisnadeln/deep-drill/plan'
import { landings } from '../src/world/moon/prefabs/eisnadeln/deep-drill/shaft'
import { helixWalk } from '../src/world/moon/prefabs/eisnadeln/voice-archive/helix'
import { NEEDLE } from '../src/world/moon/prefabs/eisnadeln/voice-archive/plan'
import { lunarSites, walkSites } from './support/lunar-site'

test('the winding stair of the voice archive leads past the alcoves to the chest on the gallery', () => {
  const climb = helixWalk().map(({ x, z, feet }): Vec3 => [x, feet, z])
  const looks = walkSites('eisnadeln', 'mond-stimmenarchiv', {
    Galerie: [[0, 1, 14], [0, 1, 4], ...climb, [-4, 46, -2], [-8, 46, 0], [-5, 46, 0], [-2, 46, 4], [0, 46, 8], [1, 46, 4]],
  })
  expect(looks).toBeGreaterThan(2)
}, 60_000)

test('no warm voice of the archive shines into its blue hall', () => {
  const reach = Math.floor(NEEDLE.room) + 1
  for (const { seed, site, read } of lunarSites('eisnadeln', 'mond-stimmenarchiv')) {
    for (let y = 1; y < NEEDLE.gallery; y++) for (let x = -reach; x <= reach; x++) for (let z = -reach; z <= reach; z++) {
      if (Math.hypot(x, z) <= NEEDLE.room + 1) expect(read(...site.world(x, y, z)), `${[x, y, z]} auf Selene-${seed}`).not.toBe(Block.Glow)
    }
  }
}, 60_000)

test('the ledge of the drilling stair overlooks the whale from head to tail and the chest behind it', () => {
  const eye: Vec3 = [2, SHELF + 7, -4]
  const sights = { Kopf: [0, LAKE.floor + 1, LAKE.z + 5], Schwanz: [0, LAKE.floor + 1, LAKE.z - 6], Truhe: [0, SHELF + 1, -26] } satisfies Record<string, Vec3>
  for (const { seed, site, read } of lunarSites('eisnadeln', 'mond-tiefenbohrung')) for (const [goal, sight] of Object.entries(sights)) {
    const between = [...line(eye, sight)].slice(0, -1).map(cell => read(...site.world(...cell)))
    expect(between.filter(block => block !== Block.Air && block !== Block.Water), `${goal} auf Selene-${seed}`).toEqual([])
  }
}, 60_000)

test('the drilling shaft leads down its landings to the chest behind the lake', () => {
  const descent = landings.map(({ x, z, feet }): Vec3 => [x, feet, z])
  const shore = [[-6, -34, -3], [-11, -34, -8], [-11, -34, -14], [-10, -34, -20], [-6, -34, -25], [-1, -34, -26]] satisfies Vec3[]
  expect(walkSites('eisnadeln', 'mond-tiefenbohrung', { Truhe: [...descent, ...shore] })).toBeGreaterThan(2)
}, 60_000)

test('the hut of the drilling crew stands open beside the derrick', () => {
  walkSites('eisnadeln', 'mond-tiefenbohrung', { Hütte: [[8, 1, 10], [9, 1, 0], [13, 1, 0], [14, 1, 3], [14, 1, -2]] })
}, 60_000)

test('the wind harp lets visitors through under its sound box and into the niche of its leg', () => {
  expect(walkSites('eisnadeln', 'mond-eisharfe', {
    Nische: [[0, 2, 10], [5, 2, 3], [5, 2, -5], [5, 2, 2], [8, 2, 3], [11, 2, 4], [12, 2, 1]],
  })).toBeGreaterThan(3)
}, 60_000)

test('every bivouac is open to its bunk, table and chest', () => {
  expect(walkSites('eisnadeln', 'mond-reifbiwak', { Truhe: [[0, 1, 5], [0, 1, 2], [0, 1, -1], [1, 1, -1]] })).toBeGreaterThan(6)
}, 60_000)
