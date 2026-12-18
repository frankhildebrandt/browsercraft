import { Box3, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { Rocket } from '../src/render/rocket'
import { RocketStation } from '../src/world/moon/rocket-station'

test('the same rocket sits on both landing pads, moves above its shadow and vanishes on a plain island', () => {
  const vessel = new Rocket()
  const island = new RocketStation(19, 110, false, 21)
  const moon = new RocketStation(0, 0, true, 4182)
  vessel.update(island, undefined, 0)
  vessel.object.updateMatrixWorld()
  const hull = vessel.object.getObjectByName('rocket')!
  const bounds = new Box3().setFromObject(hull)
  expect(bounds.min.y).toBeCloseTo(island.rocket[1])
  expect(bounds.max.y).toBeGreaterThan(island.rocket[1] + 13)
  expect(bounds.max.y).toBeLessThan(island.rocket[1] + 15)
  expect(bounds.getSize(new Vector3()).x).toBeLessThan(6)
  vessel.update(moon, { height: 24, thrust: .75, space: 0 }, 3.2)
  expect(vessel.object.getObjectByName('rocket')).toBe(hull)
  expect(hull.getWorldPosition(new Vector3()).toArray()).toEqual([.5, moon.rocket[1] + 24, .5])
  expect(vessel.object.getObjectByName('exhaust')?.visible).toBe(true)
  vessel.update(moon, undefined, 11)
  expect(vessel.object.getObjectByName('exhaust')?.visible).toBe(false)
  vessel.update(undefined, undefined, 12)
  expect(vessel.object.visible).toBe(false)
})
