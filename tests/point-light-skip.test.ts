import { ShaderChunk } from 'three'
import { expect, test } from 'vitest'
import { skipDarkPointLights } from '../src/render/point-light-skip'

test('point lights without contribution skip the lighting model, other light types stay untouched', () => {
  const before = ShaderChunk.lights_fragment_begin
  skipDarkPointLights()
  skipDarkPointLights()
  const after = ShaderChunk.lights_fragment_begin
  const guarded = 'if ( directLight.visible ) RE_Direct('
  expect(after.split(guarded)).toHaveLength(2)
  const point = after.indexOf('NUM_POINT_LIGHTS > 0')
  const spot = after.indexOf('NUM_SPOT_LIGHTS > 0')
  expect(after.indexOf(guarded)).toBeGreaterThan(point)
  expect(after.indexOf(guarded)).toBeLessThan(spot)
  expect(after.length - before.length).toBe('if ( directLight.visible ) '.length)
})
