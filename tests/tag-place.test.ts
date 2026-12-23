import { PerspectiveCamera, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { clearance, tagHeight, viewCeiling } from '../src/render/mobs/tag-place'

const looking = (at: Vector3) => {
  const camera = new PerspectiveCamera(70, 16 / 9, .1, 200)
  camera.position.set(0, 2.5, 0)
  camera.lookAt(at)
  camera.updateMatrixWorld()
  return camera
}

test('the ceiling is the height at which a place reaches the upper limit of the view, however the camera is tilted', () => {
  for (const at of [new Vector3(0, 2.5, -8), new Vector3(3, 0, -8), new Vector3(-2, 5, -8)]) {
    const camera = looking(at), place = new Vector3(1, 0, -6)
    expect(place.clone().setY(viewCeiling(camera, place)).project(camera).y).toBeCloseTo(.32, 5)
  }
})

test('a tag rests over the head, comes down when that is out of view and never sinks below half the body', () => {
  const camera = looking(new Vector3(0, 2.5, -8))
  const height = (distance: number) => tagHeight(camera, new Vector3(0, 0, -distance), 6, 6.3, .4)
  expect(height(20)).toBe(6.3)
  expect(height(8)).toBeLessThan(5)
  expect(height(8)).toBeGreaterThan(3)
  expect(height(.5)).toBe(3)
})

test('what is behind the camera keeps its place', () => {
  expect(viewCeiling(looking(new Vector3(0, 2.5, -8)), new Vector3(0, 0, 9))).toBe(Infinity)
})

test('a tag comes forward by the size of the body, but never all the way to the eye', () => {
  const eye = new Vector3()
  expect(clearance(new Vector3(0, 0, -10), eye, 2)).toBeCloseTo(.2)
  expect(clearance(new Vector3(0, 0, -1), eye, 4)).toBeLessThan(1)
})
