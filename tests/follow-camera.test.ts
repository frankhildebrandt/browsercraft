import { expect, test } from 'vitest'
import { FollowCamera } from '../src/game/follow-camera'
import { Block } from '../src/world/blocks'
import { UNKNOWN } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'

const eye: Vec3 = [-2.5, 2.62, -.5]
const forward: Vec3 = [0, 0, -1]

test('the unobstructed camera sits behind and above the shoulder', () => {
  const position = new FollowCamera().position(eye, forward, 0, () => Block.Air, .016)!
  expect(position[0]).toBeCloseTo(-1.68)
  expect(position[1]).toBeCloseTo(2.92)
  expect(position[2]).toBeCloseTo(3.15)
})

test('a wall shortens the camera and it backs out gradually when the path clears', () => {
  const camera = new FollowCamera()
  const squeezed = camera.position(eye, forward, 0, (_, __, z) => z === 1 ? Block.Stone : Block.Air, .016)!
  expect(squeezed[2]).toBeGreaterThan(eye[2])
  expect(squeezed[2]).toBeLessThan(.81)
  const cleared = camera.position(eye, forward, 0, () => Block.Air, .016)!
  expect(cleared[2]).toBeGreaterThan(squeezed[2])
  expect(cleared[2]).toBeLessThan(3.15)
})

test('nearby terrain or unloaded cells force an eye-level fallback', () => {
  for (const obstacle of [Block.Stone, UNKNOWN]) {
    expect(new FollowCamera().position(eye, forward, 0, (_, __, z) => z === 0 ? obstacle : Block.Air, .016)).toBeNull()
  }
})

test('the shoulder camera stops at the same waterline as the eyes', () => {
  const open = () => Block.Air
  const water = (_x: number, y: number) => y < 2.85
  const wetCamera = new FollowCamera().position(eye, forward, 0, open, .016, water)!
  expect(wetCamera[1]).toBeLessThan(2.85)
  expect(wetCamera[2]).toBeGreaterThan(1)

  const lowerWater = (_x: number, y: number) => y < 2.46
  const dryCamera = new FollowCamera().position(eye, [0, .15, -.989], 0, open, .016, lowerWater)!
  expect(dryCamera[1]).toBeGreaterThanOrEqual(2.46)
  expect(dryCamera[2]).toBeGreaterThan(1)
})

test('in a fight the camera eases back and up, and returns once it is over', () => {
  const camera = new FollowCamera(), open = () => Block.Air
  const calm = camera.position(eye, forward, 0, open, .016)!
  camera.fighting = true
  const start = camera.position(eye, forward, 0, open, .016)!
  expect(start[2] - calm[2]).toBeLessThan(.3)
  for (let frame = 0; frame < 200; frame++) camera.position(eye, forward, 0, open, .016)
  const fighting = camera.position(eye, forward, 0, open, .016)!
  expect(fighting[2]).toBeGreaterThan(calm[2] + 2)
  expect(fighting[1]).toBeGreaterThan(calm[1] + .5)
  camera.fighting = false
  for (let frame = 0; frame < 200; frame++) camera.position(eye, forward, 0, open, .016)
  expect(camera.position(eye, forward, 0, open, .016)![2]).toBeCloseTo(calm[2], 1)
})
