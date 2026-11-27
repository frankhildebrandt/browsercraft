import { expect, test } from 'vitest'
import { CameraShake, shakeFor } from '../src/game/camera-shake'
import { FLARE_SECONDS, flareLevel } from '../src/render/blast-flare'

test('the flash of a blast is brightest at once and over after a fraction of a second', () => {
  expect(flareLevel(0)).toBe(1)
  expect(flareLevel(.1)).toBeLessThan(flareLevel(.02))
  expect(flareLevel(FLARE_SECONDS)).toBe(0)
  expect(flareLevel(-.1)).toBe(0)
})

test('a close blast shakes the camera harder than a distant one, and the shake dies down', () => {
  expect(shakeFor(2)).toBeGreaterThan(shakeFor(20))
  expect(shakeFor(60)).toBe(0)
  const shake = new CameraShake()
  shake.kick(shakeFor(3))
  const early = Math.max(...Array.from({ length: 10 }, () => Math.hypot(...shake.offset(1 / 60))))
  expect(early).toBeGreaterThan(.05)
  for (let i = 0; i < 120; i++) shake.offset(1 / 60)
  expect(Math.hypot(...shake.offset(1 / 60))).toBeLessThan(.01)
  for (let i = 0; i < 120; i++) shake.offset(1 / 60)
  expect(shake.offset(1 / 60)).toEqual([0, 0, 0])
})
