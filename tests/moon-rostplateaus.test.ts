import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { lunarSites, walkSites } from './support/lunar-site'

test('the jaw of the star whale leads through skull and ribs to the heart and up to the forehead', () => {
  expect(walkSites('rostplateaus', 'mond-sternwal', {
    'Herz und Truhe': [[0, 1, 22], [0, 1, 13], [0, 1, 6], [0, 1.5, 3], [3, 1.5, 1], [3, 1.5, -1], [0, 1, -8]],
    Stirn: [[0, 1, 22], [0, 1, 13], [4, 13, 13]],
  })).toBeGreaterThan(3)
}, 60_000)

test('the planet clock can be entered over its steps and through the gear chamber', () => {
  expect(walkSites('rostplateaus', 'mond-planetenuhr', {
    Terrasse: [[6, 1, 22], [6, 3, 9], [0, 3, 8]],
    Werkraum: [[0, -7, 8], [3, -7, 5], [4, -7, 3], [3, -7, -3], [0, -7, -4]],
  })).toBeGreaterThan(3)
}, 60_000)

test('both decks of the ore crawler and its boom are walkable despite the tilt', () => {
  expect(walkSites('rostplateaus', 'mond-erzkriecher', {
    Ausleger: [[0, 6, -7], [0, 5, 2], [0, 4, 9], [2, 4, 9], [0, 4, 9], [0, 4, 13], [0, 3, 19], [0, 2, 24]],
    Kabine: [[0, 6, -6], [3, 6, -6], [3, 11, 0], [4, 10, 2], [4, 10, 6], [4, 9, 9], [0, 9, 9], [0, 9, 12], [3, 8, 16]],
  })).toBeGreaterThan(3)
}, 60_000)

test('each rust arch keeps its offering place open', () => {
  expect(walkSites('rostplateaus', 'mond-rostbogen', { Opferplatz: [[0, 1, 6], [-2, 1, 6], [-2, 1, 4]] })).toBeGreaterThan(8)
}, 60_000)

test('the star whale shows its flank to the station', () => {
  for (const { seed, site } of lunarSites('rostplateaus', 'mond-sternwal')) {
    const [flank, ...others] = [[20, 0], [-20, 0], [0, 20], [0, -20]].map(([x, z]) => {
      const [wx, , wz] = site.world(x, 0, z)
      return Math.hypot(wx, wz)
    })
    expect(flank, `Selene-${seed}`).toBeLessThan(Math.min(...others))
  }
})

test('the chest of the planet clock holds the three screws of its story', () => {
  for (const { site } of lunarSites('rostplateaus', 'mond-planetenuhr', 2)) {
    expect(site.chests[0].loot).toContainEqual({ id: Item.StormRivet, count: 3 })
  }
})

test('the balanced rock touches its plinth in a few blocks and hangs over it at both ends', () => {
  const rocks = [...lunarSites('rostplateaus', 'mond-rostbogen')].filter(({ site }) => site.configuration.get('Form') === 'Wackelstein')
  expect(rocks.length).toBeGreaterThan(3)
  const columns = Array.from({ length: 21 }, (_, i) => i - 10)
  for (const { seed, site } of rocks) {
    const solid = (x: number, y: number, z: number) => (site.writtenBlock(site.world(x, y, z)) ?? Block.Air) !== Block.Air
    const reach = (y: number) => columns.filter(x => columns.some(z => solid(x, y, z)))
    expect(columns.flatMap(x => columns.filter(z => solid(x, 3, z))).length, `Selene-${seed}`).toBeLessThan(6)
    expect(Math.min(...reach(8)), `Selene-${seed}`).toBeLessThan(Math.min(...reach(2)))
    expect(Math.max(...reach(7)), `Selene-${seed}`).toBeGreaterThan(Math.max(...reach(2)))
  }
})
