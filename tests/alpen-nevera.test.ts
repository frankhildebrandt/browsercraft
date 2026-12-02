import { expect, test } from 'vitest'
import { bodyIntersects } from '../src/game/player'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { Block as B } from '../src/world/block-ids'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { alpineVisit } from './helpers/alpine-visit'

test('the snow cellar is registered as an alpine infill', () => {
  expect(islandPrefabCatalog.regionalFor('alpen')).toContainEqual(expect.objectContaining({ id: 'alpen-nevera', infill: 'afterTrails' }))
})

test.each([
  { seed: 0, shed: -10, form: 'Spitzkappe mit kurzer Laube', anchor: [-178, 41, 53, 0] },
  { seed: 6, shed: 10, form: 'Flachkappe mit langer Remise', anchor: [47, 50, 180, 3] },
])('carry and chill the evening milk on Firnkrug $seed', ({ seed, shed, form, anchor }) => {
  const { site, session, notices, point, read, walk, act, depart } = alpineVisit(`alpen:Firnkrug ${seed}~reich`, 'alpen-nevera')
  expect([site.x, site.y, site.z, site.rotation]).toEqual(anchor)
  expect(site.configuration.get('Hofgestalt')).toBe(form)
  const yard = point(0, 1, 8), porch = point(shed, 1, 8), bench = point(shed, 1, 2)
  for (const stop of [yard, porch, bench]) walk(stop)
  act(shed - 2, 1, 1)
  expect(session.chestView?.slots[0]).toEqual({ id: B.MilkChurn, count: 1 })
  expect(session.moveChest(INVENTORY_SIZE, 0)).toBe(true)
  session.closeChest()
  session.select(0)
  act(shed, 0, 0, .98)
  expect(read(shed, 1, 0)).toBe(B.MilkChurn)
  act(shed, 1, 0)
  expect(notices.at(-1)).toContain('bleibt warm')
  act(shed, 1, 0, .45, true)
  expect(session.inventory.count(B.MilkChurn)).toBe(1)
  const descent = [point(0, 1, 4), point(4, -3, 4), point(4, -3, 2), point(4, -7, -3), point(0, -7, -4)]
  for (const stop of [porch, yard, ...descent]) walk(stop)
  act(0, -7, -2, .99)
  expect(read(0, -6, -2)).toBe(B.MilkChurn)
  act(0, -6, -2)
  for (let tick = 0; tick < 240; tick++) session.island.advance(SIMULATION_STEP, cell => bodyIntersects(session.player.pose.position, cell))
  expect(read(0, -6, -2)).toBe(B.ChilledMilkChurn)
  act(0, -6, -2, .45, true)
  expect(session.inventory.count(B.ChilledMilkChurn)).toBe(1)
  for (const stop of [...descent.slice(0, -1).reverse(), yard]) walk(stop)
  depart()
}, 30_000)
