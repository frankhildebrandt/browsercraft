import { expect, test } from 'vitest'
import { facadeTileAt, plasterSealAt, plasterStations } from '../src/blocks/families/plaster-stencils'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { Block as B } from '../src/world/block-ids'
import { Terrain } from '../src/world/terrain'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { alpineVisit } from './support/alpine-visit'

test('the two alpine signatures keep their Graubünden sites', () => {
  const t = new Terrain('alpen:Graubünden-3~reich', undefined, 768, 'oval')
  const locations = t.prefabs.map(p => [p.design.name, p.x, p.y, p.z, p.rotation])
  expect(locations).toContainEqual(['Steinbockwarte', 43, 98, 115, 3])
  expect(locations).toContainEqual(['Lärchenjochhütte', -99, 73, 31, 3])
})

test.each([
  { seed: 9, anchor: [79, 161, 71, 2], mask: 4, oriel: true },
  { seed: 19, anchor: [49, 132, -184, 3], mask: 3, oriel: false },
])('turn the three stencils and collect the journeyman’s proof on Serainas Kalk $seed', ({ seed, anchor, mask, oriel }) => {
  const visit = alpineVisit('alpen:Serainas Kalk ' + seed + '~reich', 'alpen-putzsterne')
  const { site, session, notices, walk, leave } = visit
  const floor = Number(site.configuration.get('Erdgeschosslage'))
  const point = (x: number, y: number, z: number) => visit.point(x, y + floor, z)
  const read = (x: number, y: number, z: number) => visit.read(x, y + floor, z)
  const use = (x: number, y: number, z: number, height?: number) => visit.use(x, y + floor, z, height)
  expect(islandPrefabCatalog.regionalFor('alpen')).toContain(site.design)
  expect(site.design.infill).toBe('afterTrails')
  expect([site.x, site.y, site.z, site.rotation]).toEqual(anchor)
  expect(site.configuration.get('Hausform')).toBe(oriel ? 'Erkerhaus mit Querheustock' : 'Langhaus mit Längsscheune')
  expect(site.configuration.get('Wendeschablonen')).toBe(mask)
  const gate = point(2, 1, 10), seal = point(-5, 1, 9)
  walk(gate)
  walk(seal)
  use(...plasterSealAt)
  expect(notices.at(-1)).toContain('Naht')
  expect(read(-5, 1, 7)).toBe(B.Limewash)
  walk(gate)
  walk(point(2, 1, 2))
  walk(point(-4, 1, 2))
  function checkStation(i: number) {
    const { at, tile } = plasterStations[i], turned = (mask >> i) & 1
    expect(read(...facadeTileAt(i))).toBe(tile + turned)
    use(at[0], at[1], at[2])
    expect(read(...facadeTileAt(i))).toBe(tile + 1 - turned)
    if (!turned) use(at[0], at[1], at[2])
    expect(read(...facadeTileAt(i))).toBe(tile)
  }
  checkStation(0)
  walk(point(2, 1, 2))
  walk(point(4, 1, 0))
  checkStation(1)
  walk(point(2, 1, 0))
  walk(point(2, 1, -7))
  checkStation(2)
  walk(gate)
  walk(seal)
  use(...plasterSealAt)
  expect(read(-5, 1, 7)).toBe(B.Air)
  use(-5, 1, 6, .35)
  expect(session.chestView?.slots[0]).toEqual({ id: B.BronzeMedallion, count: 1 })
  expect(session.moveChest(INVENTORY_SIZE, 0)).toBe(true)
  session.closeChest()
  walk(gate)
  leave()
  expect(session.inventory.count(B.BronzeMedallion)).toBe(1)
}, 30000)
