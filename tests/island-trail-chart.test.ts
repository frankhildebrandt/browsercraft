import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { cellIndex, CONNECTED_TRAILS_GENERATOR_VERSION } from '../src/world/grid'
import { islandTrailChart } from '../src/world/island-trail-chart'
import { Terrain } from '../src/world/terrain'

const seed = 'alpen:Graubünden-3~reich'

test.each([CONNECTED_TRAILS_GENERATOR_VERSION, undefined])('the overview charts the routes, forks and surviving signs for %s', version => {
  const terrain = new Terrain(seed, version, 768, 'oval')
  const { paths, signs } = islandTrailChart(terrain, [])
  const [x, , z] = terrain.dock.position
  expect(paths.some(path => [path[0], path.at(-1)!].some(point => point[0] === x && point[1] === z))).toBe(true)
  if (version === CONNECTED_TRAILS_GENERATOR_VERSION) expect(paths).toHaveLength(6 + terrain.accessRoutes.length)
  expect(signs.some(sign => sign.directions.some(direction => direction.name === 'Almhütte'))).toBe(true)
  expect(signs.some(sign => sign.directions.filter(direction => direction.name.startsWith('Gipfel')).length === 2)).toBe(true)
  const [marker] = [...terrain.trailSignBlocks()].filter(([, block]) => block === Block.TrailSign)
  const erased = islandTrailChart(terrain, [[cellIndex(...marker[0]), Block.Air]])
  expect(erased.paths).toEqual(paths)
  expect(erased.signs).toHaveLength(signs.length - 1)
})

test('the latest network is wide and lit from the dock to the summit', () => {
  const terrain = new Terrain(seed, undefined, 768, 'oval')
  const [trail] = terrain.hikingTrails
  const { rows } = trail.grade!
  expect(rows.filter(row => row.cells.length === 5).length).toBeGreaterThan(rows.length * .7)
  const approach = trail.dockApproach!
  const threeWide = approach.slice(1, -1).filter(([x, y, z], i) => {
    const [px] = approach[i]
    const [dx, dz] = px === x ? [1, 0] : [0, 1]
    return [-1, 1].every(side => {
      const [floor, id] = terrain.sampleSurface(x + dx * side, z + dz * side)
      return floor === y && id === Block.GardenPaving
    })
  })
  expect(threeWide.length).toBeGreaterThan(approach.length * .75)
  const lamps = [...terrain.trailLanternBlocks()].filter(([, block]) => block === Block.CopperLantern || block === Block.QuartzLantern)
  for (const segment of [approach, trail.ascent]) {
    const covered = segment.filter(([x, y, z]) => lamps.some(([[lx, ly, lz]]) => Math.hypot(x - lx, y - ly, z - lz) <= 12))
    expect(covered.length).toBeGreaterThan(segment.length * .9)
  }
})
