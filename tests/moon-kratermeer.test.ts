import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { Block } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'
import type { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { lunarSites, moon, moonReader, walkSites } from './support/lunar-site'

type Read = (x: number, y: number, z: number) => number

/** Read blocks in the local frame of a site. */
const localBlocks = (site: IslandPrefab, read: Read): Read => (x, y, z) => read(...site.world(x, y, z))

/** Every local cell of a box. */
function* cellsOf([x0, y0, z0]: Vec3, [x1, y1, z1]: Vec3): IterableIterator<Vec3> {
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) yield [x, y, z]
}

test('the listening bowl leads down its terraces into the hidden chamber', () => {
  const stage: Vec3[] = [[0, 11, 20], [0, 1, 4]]
  const chamber: Vec3[] = [...stage, [0, 1, -5], [0, -4, -12], [4, -4, -12], [4, -9, -5]]
  expect(walkSites('kratermeer', 'mond-ohr-der-stille', {
    Truhe: [...chamber, [4, -9, 4], [1, -9, 5]], 'Tiefe Klangschale': [...chamber, [4, -9, 0]],
  })).toBeGreaterThan(3)
}, 60_000)

test('the receiver hangs in the focus below a crown that two ribs still carry', () => {
  for (const { site, read } of lunarSites('kratermeer', 'mond-ohr-der-stille')) {
    const block = localBlocks(site, read)
    expect(block(0, 15, 0)).toBe(Block.MoonIvory)
    expect(block(0, 34, 0)).toBe(Block.MoonIvory)
    expect(block(0, 28, -3)).toBe(Block.AnchorChain)
    const side = { Links: -1, Rechts: 1 }[site.configuration.get('Gebrochene Rippe') as string]
    const lights = side ? [...cellsOf([5, 2, 2], [14, 12, 9])].filter(([x, y, z]) => block(side * x, y, z) === Block.FrostBeacon) : []
    expect(lights, 'Licht im abgebrochenen Ende').toHaveLength(side ? 1 : 0)
  }
}, 60_000)

test('the crown of the listening bowl is usually whole and its gate always opens to the moon', () => {
  const looks = Array.from({ length: 30 }, (_, i) => {
    const site = moon('kratermeer', `Selene-${i}`).prefabs.find(({ design }) => design.id === 'mond-ohr-der-stille')!
    expect(site.accessPoints, `Selene-${i}`).toHaveLength(1)
    return site.configuration.get('Gebrochene Rippe')
  })
  const whole = looks.filter(look => look === 'Keine').length
  for (const side of ['Links', 'Rechts']) expect(whole).toBeGreaterThan(looks.filter(look => look === side).length)
}, 60_000)

test('both halves of the Wanderstern and the lookout above its camp can be reached', () => {
  const breach: Vec3[] = [[0, 1, 6], [0, 1, 0]]
  expect(walkSites('kratermeer', 'mond-wanderstern-wrack', {
    Frachtraum: [...breach, [-12, 6, -2]], Cockpit: [...breach, [8, 3, 2], [10, 2, 4], [12, 2, 4]],
    Lager: [[0, 1, 10], [8, 1, 11], [11, 1, 11]], Liegestuhl: [[0, 1, 10], [7, 1, 10], [7, 9, 7]],
  })).toBeGreaterThan(3)
}, 60_000)

test('the break of the Wanderstern stays open to the view from the entrance', () => {
  for (const { seed, site, read } of lunarSites('kratermeer', 'mond-wanderstern-wrack')) {
    const block = localBlocks(site, read)
    for (const cell of cellsOf([-1, 4, -5], [2, 8, 11])) expect(block(...cell), `${cell} auf Selene-${seed}`).toBe(Block.Air)
  }
}, 60_000)

test('nobody who climbs about the wreck is caught in its furrow', () => {
  for (const seed of [0, 1, 2, 102, 105, 106, 109]) {
    const terrain = moon('kratermeer', `Selene-${seed}`)
    const site = terrain.prefabs.find(({ design }) => design.id === 'mond-wanderstern-wrack')!
    const dug = pits(localBlocks(site, moonReader(terrain)), [-32, -6, -15], [-4, 12, 17])
      .filter(([x, y, z]) => site.writtenBlock(site.world(x, y - 1, z)) !== undefined)
    expect(dug, `Selene-${seed}`).toEqual([])
  }
}, 60_000)

const sideways = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const

/** Standing places inside a box into which a visitor can drop, but from which nobody walks or hops back out. */
function pits(block: Read, low: Vec3, high: Vec3): Vec3[] {
  const open = (x: number, y: number, z: number) => blocks[block(x, y, z)]?.solid !== true
  const trapped = new Set([...cellsOf(low, high)]
    .filter(([x, y, z]) => !open(x, y - 1, z) && open(x, y, z) && open(x, y + 1, z)).map(String))
  const free = [...trapped].map(place => place.split(',').map(Number))
    .filter(([x, , z]) => x === low[0] || x === high[0] || z === low[2] || z === high[2])
  for (const place of free) trapped.delete(String(place))
  for (const [x, y, z] of free) for (const [dx, dz] of sideways) for (let from = y - 1; from <= high[1]; from++) {
    const neighbour = [x + dx, from, z + dz]
    if (trapped.delete(String(neighbour))) free.push(neighbour)
  }
  return free.flatMap(([x, y, z]) => sideways.flatMap(([dx, dz]) => {
    if (!open(x + dx, y, z + dz) || !open(x + dx, y + 1, z + dz)) return []
    let floor = y
    while (floor > low[1] && open(x + dx, floor - 1, z + dz)) floor--
    const landing: Vec3 = [x + dx, floor, z + dz]
    return trapped.has(String(landing)) ? [landing] : []
  }))
}

test('the glass of the homesick garden leaves no gap and its lanterns hang from boughs, never over the pond', () => {
  for (const { seed, site, read } of lunarSites('kratermeer', 'mond-heimwehgarten')) {
    const block = localBlocks(site, read)
    const lanterns = []
    for (const [x, y, z] of cellsOf([-8, 1, -8], [8, 10, 8])) {
      const id = block(x, y, z), along = id - Block.PromenadeWindow
      if (id === Block.HangingLantern) lanterns.push([x, y, z])
      if (along !== 0 && along !== 1) continue
      const spansX = (along + site.rotation) % 2 === 0
      for (const end of [-1, 1]) {
        const next = spansX ? block(x + end, y, z) : block(x, y, z + end)
        expect(next, `Scheibe ${[x, y, z]} auf Selene-${seed}`).not.toBe(Block.Air)
      }
    }
    expect(lanterns).toHaveLength(3)
    for (const [x, y, z] of lanterns) {
      expect([Block.MapleLog, Block.BirchLog, Block.Log]).toContain(block(x, y + 1, z))
      expect(block(x, 0, z)).not.toBe(Block.Water)
    }
  }
}, 60_000)

test('the airlock of the homesick garden leads past the tree to its table, bench and pond', () => {
  expect(walkSites('kratermeer', 'mond-heimwehgarten', {
    Truhe: [[0, 1, 11], [0, 1, 2], [4, 1, 2], [4, 1, -1]], Teich: [[0, 1, 11], [0, 1, 2], [1, 1, -3]], Beete: [[0, 1, 11], [0, 1, 4], [-5, 1, 4]],
  })).toBeGreaterThan(3)
}, 60_000)

test('survey points keep their samples within reach', () => {
  expect(walkSites('kratermeer', 'mond-messpunkt', { Proben: [[0, 1, 4], [2, 1, 4]] })).toBeGreaterThan(6)
}, 60_000)
