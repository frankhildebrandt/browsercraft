import { expect, test } from 'vitest'
import { resonanceBowlId, resonancePitches } from '../src/blocks/families/resonance-bowl'
import { bodyIntersects } from '../src/game/player'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { Block as B } from '../src/world/block-ids'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { alpineVisit } from './helpers/alpine-visit'

test('the thermal bath belongs to the alpine infill pool', () => {
  expect(islandPrefabCatalog.regionalFor('alpen')).toContainEqual(expect.objectContaining({ id: 'alpen-schichtbad', infill: 'afterTrails' }))
})

test.each([
  { seed: 27, anchor: [-129, 47, -32, 3], side: -1, silent: 2, form: 'Breiter Terrassenflügel' },
  { seed: 7, anchor: [113, 48, 53, 1], side: 1, silent: 0, form: 'Hohe Klangwarte' },
])('follow the echo to the spring and back on Quellstimme $seed', ({ seed, anchor, side, silent, form }) => {
  const { site, session, tones, notices, point, act, read, walk, depart } = alpineVisit(`alpen:Quellstimme ${seed}~reich`, 'alpen-schichtbad')
  expect([site.x, site.y, site.z, site.rotation]).toEqual(anchor)
  expect(site.configuration.get('Dachlandschaft')).toBe(form)
  expect(site.configuration.get('Stumme Lage')).toBe(silent)
  const porch = point(0, 1, 15), hall = point(0, 1, 10)
  walk(porch)
  walk(hall)
  const voices = resonancePitches.filter(pitch => pitch !== silent)
  for (const pitch of voices) {
    const x = (pitch - 1) * 3
    walk(point(x, 1, 10))
    act(x, 2, 8)
    expect(read(x, 2, 8)).toBe(resonanceBowlId(pitch, true))
    expect(read(x, 3 + pitch, 7)).toBe(B.QuartzPillar)
  }
  const reference = [...tones]
  expect(reference).toHaveLength(2)
  const passage = [point(5, 1, 9), point(5, 1, 6), point(0, 1, 5), point(0, 1, 1)]
  for (const stop of passage) walk(stop)
  walk(point(side * 4, 1, 0))
  walk(point(side * 6, 0, 0))
  expect(read(side * 6, 0, 0)).toBe(B.Water)
  walk(point(side * 6, 0, 1))
  walk(point(side * 4, 1, 1))
  const lock = point(1, 1, -3)
  walk(point(1, 1, 0))
  walk(lock)
  act(0, 1, -5)
  expect(notices.at(-1)).toContain('bleibt still')
  expect(read(0, 1, -7)).toBe(B.WindAshlar)
  for (const pitch of voices) {
    const x = (pitch - 1) * 3
    walk(point(x, 1, -3))
    act(x, 1, -2)
    expect(read(x, 1, -2)).toBe(resonanceBowlId(pitch, true))
  }
  expect(tones.slice(2)).toEqual(reference)
  walk(lock)
  act(0, 1, -5)
  for (let tick = 0; tick < 240; tick++) session.island.advance(SIMULATION_STEP, cell => bodyIntersects(session.player.pose.position, cell))
  expect(read(0, 1, -7)).toBe(B.Air)
  expect(read(0, 2, -7)).toBe(B.Air)
  walk(point(1, 1, -8))
  walk(point(1, 1, -9))
  expect(read(0, 0, -12)).toBe(B.Water)
  act(3, 1, -9)
  expect(session.chestView?.slots[0]).toEqual({ id: B.CeramicJug, count: 1 })
  expect(session.moveChest(INVENTORY_SIZE, 0)).toBe(true)
  session.closeChest()
  for (const stop of [point(1, 1, -8), lock, point(1, 1, 0), ...passage.slice().reverse(), hall, porch]) walk(stop)
  depart()
  expect(session.inventory.count(B.CeramicJug)).toBe(1)
}, 30_000)
