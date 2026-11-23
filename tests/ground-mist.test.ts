import { Color, Vector2 } from 'three'
import { expect, test } from 'vitest'
import { GroundMist, groundMistStrength } from '../src/render/ground-mist'
import { Precipitation } from '../src/render/precipitation'

test('ground mist follows weather density and uses the existing precipitation cover map', () => {
  expect(groundMistStrength(0)).toBe(0)
  expect(groundMistStrength(.28)).toBeLessThan(groundMistStrength(.67))
  expect(groundMistStrength(.86)).toBe(1)
  const precipitation = new Precipitation()
  const mist = new GroundMist(precipitation.ground, { value: new Color() })
  expect(mist.uniforms.groundMistRoof).toBe(precipitation.ground.rainCeiling)
  expect(mist.uniforms.groundMistOrigin).toBe(precipitation.ground.rainOrigin)
  mist.update(.7, -3, 2, false)
  const drift = mist.uniforms.groundMistDrift.value
  expect(drift).toBeInstanceOf(Vector2)
  expect(drift.x).toBeLessThan(0)
  expect(drift.y).toBeGreaterThan(0)
  expect(mist.uniforms.groundMistSteps.value).toBe(3)
})
