import { expect, test } from 'vitest'
import { stationSigns } from '../src/render/metro-station-signs'
import { Block } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { terrainReader, walk } from './metro-walk'

test('a continuous brass inlay leads around the blind bend between U1 and U2 at Nordhöhe', () => {
  const terrain = new Terrain('urban:Kiesel', undefined, 3072, 'wild', 'urban')
  const read = terrainReader(terrain)
  for (let x = 2; x >= -26; x--) expect(read(x, 23, -76), `x=${x}`).toBe(Block.BrassPanel)
  for (let z = -76; z >= -88; z--) expect(read(-26, 23, z), `z=${z}`).toBe(Block.BrassPanel)
  for (let i = 1; i < 8; i++) {
    expect(read(2, 23, -76 - i)).toBe(Block.BrassPanel)
    expect(read(-26 - i, 23, -88)).toBe(Block.BrassPanel)
  }
  expect(read(-12, 23, -75)).toBe(Block.SlateMosaic)
  const route: Vec3[] = [[2.5, 24, -82.5], [2.5, 24, -75.5], [-25.5, 24, -75.5], [-25.5, 24, -87.5], [-32.5, 24, -87.5]]
  expect(walk(read, route)[1]).toBeCloseTo(24)
  expect(walk(read, route.reverse())[1]).toBeCloseTo(24)
})

test('passengers approaching the corner from either end see the turn to their connecting line', () => {
  const { network } = new Terrain('urban:Kiesel', undefined, 3072, 'wild', 'urban').metro!
  const corner = stationSigns(network).filter(s => Math.hypot(s.position[0] + 25.5, s.position[2] + 75.5) <= 3)
  const west = corner.find(s => s.line === 1), south = corner.find(s => s.line === 0)
  expect(west).toMatchObject({ arrow: '→', subtitle: 'Ost-West-Linie' })
  expect(Math.sin(west!.yaw)).toBeCloseTo(1)
  expect(south).toMatchObject({ arrow: '←', subtitle: 'Nord-Süd-Linie' })
  expect(Math.cos(south!.yaw)).toBeCloseTo(-1)
})

test('the first sign at a stair landing points around the corner instead of at the wall', () => {
  const { network } = new Terrain('urban:Kiesel', undefined, 3072, 'wild', 'urban').metro!
  const signs = stationSigns(network).filter(s => s.position[1] > 24 && s.position[1] < 27 && s.title === 'Umstieg')
  const atStair = signs.filter(s => Math.abs(s.position[0] - 2.5) < 1 && Math.abs(s.position[2] + 78.5) < 1)
  expect(atStair).toHaveLength(1)
  expect(atStair[0]).toMatchObject({ line: 1, arrow: '→' })
  const returning = signs.find(s => Math.abs(s.position[0]) < 1 && s.position[2] === -75.5)
  expect(returning).toMatchObject({ line: 0, arrow: '←' })
})

test('one landing sign covers both branches when the fork starts two blocks before the end of the stair', () => {
  const { network } = new Terrain('smaragdtal:Station strip~normal', undefined, 6144, 'strip', 'smaragdtal').metro!
  const [main] = network.stops
  const signs = stationSigns(network)
  const sign = signs.find(s => s.title === 'Umstieg' && s.position[1] > 24 &&
    Math.hypot(s.position[0] - main.platform[0], s.position[2] - main.platform[2]) < 4)
  expect(sign?.branches).toEqual([{ line: 1, arrow: '←' }, { line: 2, arrow: '→' }])
  const fromU2 = signs.find(s => s.branches && s.position[0] < main.platform[0] && Math.sin(s.yaw) < -.99 &&
    Math.hypot(s.position[0] - main.platform[0], s.position[2] - main.platform[2]) < 5)
  expect(fromU2?.branches).toEqual([{ line: 2, arrow: '←' }, { line: 0, arrow: '→' }])
}, 30000)
