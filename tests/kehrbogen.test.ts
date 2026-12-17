import { expect, test } from 'vitest'
import { Block as B } from '../src/world/block-ids'
import { railHeight } from '../src/world/metro/grades'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { bend } from '../src/world/prefabs/island/parts/kehrbogen/spans'
import { Terrain } from '../src/world/terrain'
import { prefabVisitor } from './prefab-visitor'

test('the infill preserves the two published Graubünden landmarks', () => {
  expect(islandPrefabCatalog.regionalFor('alpen')).toContainEqual(expect.objectContaining({ id: 'alpen-kehrbogen', infill: 'afterTrails' }))
  const t = new Terrain('alpen:Graubünden-3~reich', undefined, 768, 'oval')
  const sites = t.prefabs.map(p => [p.design.name, p.x, p.y, p.z, p.rotation])
  expect(sites).toContainEqual(['Steinbockwarte', 43, 98, 115, 3])
  expect(sites).toContainEqual(['Lärchenjochhütte', -99, 73, 31, 3])
}, 30_000)

test.each([
  { seed: 106, at: [-57, 134, -143, 2], entry: [-57, 129, -172], style: 'Zwei weite Bögen', span: 12 },
  { seed: 54, at: [-101, 69, 75, 2], entry: [-101, 66, 48], style: 'Drei kurze Bögen', span: 8 },
])('walk the curve and shunt the ore wagon on Kehrrötel $seed', ({ seed, at, entry, style, span }) => {
  const v = prefabVisitor(`alpen:Kehrrötel ${seed}~reich`, 'alpen-kehrbogen')
  expect([v.site.x, v.site.y, v.site.z, v.site.rotation]).toEqual(at)
  expect(v.site.accessPoints[0].at).toEqual(entry)
  expect(v.site.configuration.get('Gewölbe')).toBe(style)
  for (let z = 12 - span / 2; z >= -12; z -= span) {
    expect(v.read(bend(z), 2, z)).toBe(B.Air)
    expect(v.read(bend(z), 8, z)).toBe(B.SlateAshlar)
    expect(v.read(bend(z + span / 2), 3, z + span / 2)).toBe(B.LimestoneAshlar)
  }
  const metro = v.world.terrain.metro!.network
  expect(metro.lines.length).toBeGreaterThan(0)
  for (const line of metro.lines) for (const track of [line.track, line.reverse?.track ?? []]) {
    for (let i = 1; i < track.length; i++) {
      const [x0, z0] = track[i - 1], [x1, z1] = track[i]
      for (let z = Math.max(v.site.minZ, Math.min(z0, z1)); z <= Math.min(v.site.maxZ, Math.max(z0, z1)); z++) {
        for (let x = Math.max(v.site.minX, Math.min(x0, x1)); x <= Math.min(v.site.maxX, Math.max(x0, x1)); x++) {
          const y = Math.round(railHeight(line, x, z))
          for (let h = 0; h <= 3; h++) expect(v.site.writtenBlock([x, y + h, z])).toBeUndefined()
        }
      }
    }
  }
  const way = [v.point(0, 9, 14), ...[10, 6, 2, -2, -6, -10, -12].map(z => v.point(bend(z), 9, z)),
    v.point(6, 9, -14), v.point(6, 9, -16)]
  for (const stop of [...v.approach.slice(1), ...way]) v.walk(stop)
  expect(v.read(8, 9, -19)).toBe(B.DepotCart)
  v.interact(7, 9, -16)
  expect(v.read(10, 9, -19)).toBe(B.DepotCart)
  expect(v.read(8, 9, -19)).toBe(B.MineTrack + v.site.rotation % 2)
  v.world.set(...v.site.world(8, 9, -19), B.FreightCrate)
  v.interact(7, 9, -16)
  expect(v.notices.at(-1)).toContain('Ladegleis')
  expect(v.read(10, 9, -19)).toBe(B.DepotCart)
  v.world.set(...v.site.world(8, 9, -19), B.MineTrack + v.site.rotation % 2)
  v.interact(7, 9, -16)
  expect(v.read(8, 9, -19)).toBe(B.DepotCart)
  for (const stop of [...way.slice(0, -1).reverse(), ...v.approach.slice().reverse()]) v.walk(stop)
}, 30_000)
