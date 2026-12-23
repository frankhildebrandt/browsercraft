import { PerspectiveCamera } from 'three'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { abilities } from '../src/game/combat/abilities'
import type { AbilityId } from '../src/game/combat/abilities'
import { classes } from '../src/game/combat/classes'
import type { ClassId } from '../src/game/combat/classes'
import type { CombatEvent } from '../src/game/combat/combat-wire'
import type { FighterRef } from '../src/game/combat/fighter'
import { abilityLook, schoolLooks } from '../src/render/combat/ability-looks'
import { flightSeconds } from '../src/render/combat/bolts'
import { classOf, classWeapons } from '../src/render/combat/class-weapons'
import { FightEffects } from '../src/render/combat/fight-effects'
import type { FighterBody } from '../src/render/combat/fighter-body'
import { lightningPath } from '../src/render/combat/shapes'

beforeEach(() => {
  const gradient = { addColorStop() {} }
  const context = { createRadialGradient: () => gradient, fillRect() {} }
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
})
afterEach(() => { vi.unstubAllGlobals() })

const camera = new PerspectiveCamera()
const body = (x: number): FighterBody => ({ feet: [x, 0, 0], height: 1.8, radius: .4, yaw: 0, hands: [[x, 1.2, 0]] })

function arena() {
  const bodies = new Map<FighterRef, FighterBody>([['me', body(0)], [7, body(12)]])
  const flashes: number[] = []
  const effects = new FightEffects(fighter => bodies.get(fighter), { flash: ([x]) => flashes.push(x), tremble: () => {} }, () => [0, 1, 0])
  /** Meshes in the scene, without the pools that are always there. */
  const count = () => { let meshes = 0; effects.object.traverse(() => { meshes++ }); return meshes }
  const run = (seconds: number) => { for (let past = 0; past < seconds; past += .05) effects.update(.05, camera) }
  return { bodies, effects, flashes, count, run }
}

test('a spell flies to its target, follows it there and flashes only on arrival', () => {
  const { bodies, effects, flashes, run } = arena()
  const delay = effects.event(['hit', 'me', 7, 'ember-lance', 30, 0])
  expect(delay).toBeCloseTo(flightSeconds('fire', 12), 1)
  bodies.set(7, body(15))
  run(delay - .1)
  expect(flashes).toEqual([])
  run(.2)
  expect(flashes).toEqual([15])
})

test('a blow in melee and a flash from the sky are felt at once', () => {
  const { effects, flashes } = arena()
  expect(effects.event(['hit', 7, 'me', 'bite', 9, 0])).toBe(0)
  expect(effects.event(['hit', 'me', 7, 'storm-strike', 40, 1])).toBe(0)
  expect(flashes).toEqual([0, 12])
  // Whoever is out of view gets no effect.
  expect(effects.event(['hit', 'me', 99, 'ember-lance', 30, 0])).toBe(0)
})

test('every ability can be shown and leaves nothing behind', () => {
  const { effects, count, run } = arena()
  const before = count()
  for (const id of Object.keys(abilities) as AbilityId[]) {
    const events: CombatEvent[] = [['cast', 'me', id, .3, 7, [6, 0, 0]], ['hit', 'me', 7, id, 20, 1], ['miss', 7, 'me', id], ['burst', 'me', id, [6, 0, 0]]]
    for (const event of events) effects.event(event)
    run(.1)
  }
  expect(count()).toBeGreaterThan(before)
  run(4)
  expect(count()).toBe(before)
})

test('lasting effects cling to their bearer until they end or it falls', () => {
  const { effects, count, run } = arena()
  const before = count()
  effects.event(['aura', 'me', 'steadfast'])
  effects.event(['aura', 7, 'vine-grasp'])
  run(1)
  expect(count()).toBeGreaterThan(before)
  effects.event(['die', 7])
  run(60)
  expect(count()).toBe(before)
})

test('every ability has the colours of its school, and every class fights with its own weapon', () => {
  for (const id of Object.keys(abilities) as AbilityId[]) expect(schoolLooks[abilityLook(id).school]).toBeDefined()
  expect([abilityLook('ember-lance').school, abilityLook('frost-bind').school, abilityLook('spring-blessing').school]).toEqual(['fire', 'frost', 'life'])
  for (const id of Object.keys(classes) as ClassId[]) for (const { ability } of classes[id].abilities) expect(classOf(ability)).toBe(id)
  expect(Object.keys(classWeapons('guardian'))).toEqual(['weapon', 'shield'])
  expect(Object.keys(classWeapons('tracker'))).toEqual(['bow'])
  expect(Object.keys(classWeapons('wanderer'))).toEqual([])
})

test('lightning starts and ends exactly where it should', () => {
  const path = lightningPath([0, 20, 0], [3, 1, 2])
  expect(path[0]).toEqual([0, 20, 0])
  expect(path.at(-1)).toEqual([3, 1, 2])
})
