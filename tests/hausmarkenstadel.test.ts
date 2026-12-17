import { expect, test } from 'vitest'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { Block as B } from '../src/world/block-ids'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { alpineVisit } from './support/alpine-visit'

test.each([
  { seed: 'Graubünden-3', anchor: [-47, 70, 75, 2], length: 5, fork: false },
  { seed: 'Mines Tenne 2', anchor: [-36, 71, 194, 2], length: 7, fork: false },
  { seed: 'Mines Tenne 1', anchor: [66, 64, 39, 3], length: 5, fork: true },
])('walk the threshing floor and return a marked sheaf on $seed', ({ seed, anchor, length, fork }) => {
  const { site, session, notices, point, read, walk, use, leave } = alpineVisit('alpen:' + seed + '~reich', 'alpen-hausmarkenstadel')
  expect(islandPrefabCatalog.regionalFor('alpen')).toContain(site.design)
  expect(site.design.infill).toBe('afterTrails')
  expect([site.x, site.y, site.z, site.rotation]).toEqual(anchor)
  if (seed === 'Graubünden-3') {
    const places = session.world.terrain.prefabs.map(p => [p.design.name, p.x, p.y, p.z, p.rotation])
    expect(places).toContainEqual(['Steinbockwarte', 43, 98, 115, 3])
    expect(places).toContainEqual(['Lärchenjochhütte', -99, 73, 31, 3])
  }
  expect(site.configuration.get('Speicherform')).toBe(length === 5 ? 'Hoher Lüfterstadel' : 'Breite Langtenne')
  expect(read(2 - length, 2, length - 1)).toBe(B.EbonyLog)
  expect(read(2 - length, 3, length - 1)).toBe(B.StaddleStone + 4)
  expect(read(0, 2, 0)).toBe(B.Air)
  const x = fork ? -3 : 3, z = 3 - length
  const bundle = fork ? B.ForkSheaf : B.ArchSheaf
  walk(point(0, 6, length + 2))
  walk(point(0, 6, length - 1))
  use(-3, 6, length - 1)
  expect(session.chestView?.slots[0]).toEqual({ id: bundle, count: 1 })
  expect(session.moveChest(INVENTORY_SIZE, 0)).toBe(true)
  session.closeChest()
  walk(point(0, 6, z + 2))
  walk(point(-x, 6, z + 2))
  use(-x, 8, z)
  expect(notices.at(-1)).toContain(fork ? 'Brückenkerbe' : 'Gabelkerbe')
  walk(point(x, 6, z + 2))
  use(x, 6, z, .99)
  expect(read(x, 7, z)).toBe(bundle)
  use(x, 8, z)
  expect(read(x, 8, z)).toBe(B.CopperLantern)
  expect(read(x, 7, z)).toBe(B.HayBale)
  expect(session.inventory.count(bundle)).toBe(0)
  walk(point(0, 6, z + 2))
  walk(point(0, 6, length + 2))
  leave()
  expect(read(x, 8, z)).toBe(B.CopperLantern)
  expect(read(x, 7, z)).toBe(B.HayBale)
}, 30000)
