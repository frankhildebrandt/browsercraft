import { expect, test } from 'vitest'
import makeScene from '../scenes/suonensteg'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { Terrain } from '../src/world/terrain'

test('the Suonensteg uses a spare Alpine site and preserves the published Graubünden landmarks', () => {
  expect(islandPrefabCatalog.regionalFor('alpen')).toContainEqual(expect.objectContaining({ id: 'suonensteg', landmark: true, infill: 'afterTrails' }))
  const terrain = new Terrain('alpen:Graubünden-3~reich', undefined, 768, 'oval')
  expect(terrain.prefabs.map(p => [p.design.id, p.x, p.y, p.z, p.rotation])).toEqual(expect.arrayContaining([
    ['regional-alpen-lookout', 43, 98, 115, 3], ['regional-alpen-refuge', -99, 73, 31, 3],
  ]))
})

test.each([
  ['58', 'kraut', 'Gedeckte Lehne', '-109 / 180 / -151 / 1'],
  ['6', 'beide', 'Hornkanzel', '106 / 65 / -5 / 0'],
])('the visitor follows the flume, irrigates %s / %s and returns to the trail', (seed, wiesen, form, anker) => {
  const { report } = makeScene({ seed, wiesen })
  expect(report.measurements).toMatchObject({ form, anker })
  expect(report.differences).toEqual([])
})
