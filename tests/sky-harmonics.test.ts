import { DataUtils } from 'three'
import { expect, test } from 'vitest'
import { projectCubeFaces } from '../src/render/sky-harmonics'

const SIZE = 8

function face(red: number, green = red, blue = red) {
  const pixels = new Uint16Array(SIZE * SIZE * 4)
  for (let i = 0; i < pixels.length; i += 4) {
    pixels.set([DataUtils.toHalfFloat(red), DataUtils.toHalfFloat(green), DataUtils.toHalfFloat(blue), DataUtils.toHalfFloat(1)], i)
  }
  return pixels
}

test('a uniform sky projects onto the constant band alone', () => {
  const { coefficients } = projectCubeFaces(Array.from({ length: 6 }, () => face(.5, .25, 1)), SIZE)
  const constant = .5 * .282095 * 4 * Math.PI
  expect(coefficients[0].x).toBeCloseTo(constant, 3)
  expect(coefficients[0].y).toBeCloseTo(constant / 2, 3)
  expect(coefficients[0].z).toBeCloseTo(constant * 2, 3)
  for (const coefficient of coefficients.slice(1)) expect(coefficient.length()).toBeLessThan(1e-3)
})

test('a bright zenith tilts the linear band upward', () => {
  const faces = Array.from({ length: 6 }, (_, index) => face(index === 2 ? 4 : .2))
  const { coefficients } = projectCubeFaces(faces, SIZE)
  expect(coefficients[1].x).toBeGreaterThan(.5)
  expect(Math.abs(coefficients[2].x)).toBeLessThan(1e-3)
  expect(Math.abs(coefficients[3].x)).toBeLessThan(1e-3)
})
