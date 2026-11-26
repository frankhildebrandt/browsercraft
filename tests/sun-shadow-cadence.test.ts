import { expect, test } from 'vitest'
import { Box3, PerspectiveCamera, Vector3 } from 'three'
import { SkyLighting, sunTurnTolerance } from '../src/render/sun'
import { DAY_LENGTH } from '../src/world/night-sky'

const FRAME = 1 / 60

function sunAt(time: number) {
  const angle = time / DAY_LENGTH * Math.PI * 2
  return new Vector3(Math.cos(angle) * .73, Math.sin(angle), -.54).normalize()
}

function standingCamera() {
  const camera = new PerspectiveCamera(65, 16 / 9, .1, 400)
  camera.position.set(4, 40, 4)
  camera.updateMatrixWorld(true)
  return camera
}

/** Count shadow refreshes while the clock runs from `start` for `seconds` with a still camera. */
function refreshes(lighting: SkyLighting, camera: PerspectiveCamera, start: number, seconds: number) {
  let count = 0
  for (let now = start; now < start + seconds; now += FRAME) {
    if (lighting.update(camera, sunAt(now), 1, now, 0, 0)) count++
  }
  return count
}

function shadowingSky() {
  const lighting = new SkyLighting()
  lighting.configure(true, 55)
  return lighting
}

test('a still camera refreshes the shadow map only a few times per second while the sun moves', () => {
  const lighting = shadowingSky()
  const camera = standingCamera()
  const noon = DAY_LENGTH / 4
  refreshes(lighting, camera, noon - 1, 1)
  expect(refreshes(lighting, camera, noon, 4)).toBeLessThanOrEqual(16)
})

test('a few steps inside a wide shadow map keep it, walking farther redraws it on the next allowed frame', () => {
  const lighting = new SkyLighting()
  lighting.configure(true, 135)
  const camera = standingCamera()
  const noon = DAY_LENGTH / 4
  refreshes(lighting, camera, noon - 1, 1)
  camera.position.x += 1
  camera.updateMatrixWorld(true)
  expect(lighting.update(camera, sunAt(noon + .1), 1, noon + .1, 0, 0)).toBe(false)
  camera.position.x += 4
  camera.updateMatrixWorld(true)
  expect(lighting.update(camera, sunAt(noon + .2), 1, noon + .2, 0, 0)).toBe(true)
})

test('a small shadow map still follows the camera within a block', () => {
  const lighting = shadowingSky()
  const camera = standingCamera()
  const noon = DAY_LENGTH / 4
  refreshes(lighting, camera, noon - 1, 1)
  camera.position.x += 1.8
  camera.updateMatrixWorld(true)
  expect(lighting.update(camera, sunAt(noon + .2), 1, noon + .2, 0, 0)).toBe(true)
})

test('only changes inside the drawn shadow volume invalidate the shadow map', () => {
  const lighting = shadowingSky()
  const camera = standingCamera()
  const noon = DAY_LENGTH / 4
  refreshes(lighting, camera, noon - 1, 1)
  lighting.invalidateWithin(new Box3(new Vector3(800, 0, 800), new Vector3(816, 80, 816)))
  expect(lighting.update(camera, sunAt(noon + .05), 1, noon + .05, 0, 0)).toBe(false)
  lighting.invalidateWithin(new Box3(new Vector3(0, 0, 0), new Vector3(16, 80, 16)))
  expect(lighting.update(camera, sunAt(noon + .1), 1, noon + .1, 0, 0)).toBe(true)
})

test('an invalidated shadow map refreshes by day but stays untouched while the sun is below the horizon', () => {
  const lighting = shadowingSky()
  const camera = standingCamera()
  const noon = DAY_LENGTH / 4
  refreshes(lighting, camera, noon - 1, 1)
  lighting.invalidate()
  expect(lighting.update(camera, sunAt(noon + .2), 1, noon + .2, 0, 0)).toBe(true)

  const midnight = DAY_LENGTH * 3 / 4
  lighting.invalidate()
  camera.position.x += 6
  camera.updateMatrixWorld(true)
  expect(refreshes(lighting, camera, midnight, 2)).toBe(0)
})

test('the first sunrise after the night refreshes the stale shadow map', () => {
  const lighting = shadowingSky()
  const camera = standingCamera()
  refreshes(lighting, camera, DAY_LENGTH * 3 / 4, 1)
  expect(refreshes(lighting, camera, DAY_LENGTH - .5, 2)).toBeGreaterThan(0)
})

test('a low sun tolerates a much smaller turn than a high sun before shadows are redrawn', () => {
  expect(sunTurnTolerance(.17)).toBeLessThan(sunTurnTolerance(.88) / 20)
})

test('entering at night draws the shadow map once, then waits for the sun to rise', () => {
  const lighting = shadowingSky()
  const camera = standingCamera()
  const midnight = DAY_LENGTH * .75
  expect(lighting.update(camera, sunAt(midnight), 0, midnight, 0, 0)).toBe(true)
  expect(refreshes(lighting, camera, midnight + 1, 4)).toBe(0)
  lighting.configure(true, 80, 2048)
  expect(lighting.update(camera, sunAt(midnight + 6), 0, midnight + 6, 0, 0)).toBe(true)
})
