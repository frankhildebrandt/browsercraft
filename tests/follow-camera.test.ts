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
