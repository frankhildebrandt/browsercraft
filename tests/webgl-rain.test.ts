import { filmDropsGlsl, rainImpactGlsl } from 'slop3.js/webgl/rain-impacts'
import { screenReflectionsGlsl } from 'slop3.js/webgl/screen-reflections'
import { skyNoiseGlsl, wetGroundGlsl, wetSheenGlsl } from 'slop3.js/webgl/wet-ground'
import { MeshStandardMaterial, ShaderLib, type WebGLRenderer } from 'three'
import { expect, test } from 'vitest'
import { makeAtmosphere } from '../src/render/environment'
import { applyGroundRain } from '../src/render/ground-rain'
import { FrameHistory } from '../src/render/post/frame-history'
import { FrameView } from '../src/render/post/frame-view'
import { Precipitation } from '../src/render/precipitation'
import { ScreenReflections } from '../src/render/screen-reflections'

test('puddles keep the rain inputs when history tracing is toggled on and off', () => {
  const material = new MeshStandardMaterial()
  const air = makeAtmosphere()
  const wetness = { value: .8 }
  const history = new FrameHistory(new FrameView())
  const reflections = new ScreenReflections(history.uniforms)
  applyGroundRain(material, new Precipitation().ground, air, wetness)
  reflections.apply(material)
  for (const enabled of [false, true, false]) {
    reflections.set(enabled)
    const shader = { ...ShaderLib.standard, uniforms: { ...ShaderLib.standard.uniforms } }
    material.onBeforeCompile(shader as Parameters<typeof material.onBeforeCompile>[0], {} as WebGLRenderer)
    for (const part of [skyNoiseGlsl, wetGroundGlsl, wetSheenGlsl, rainImpactGlsl, filmDropsGlsl]) {
      expect(shader.fragmentShader.split(part)).toHaveLength(2)
    }
    expect(shader.uniforms.groundWetness).toBe(wetness)
    expect(shader.uniforms.groundRainfall).toBe(air.rainfall)
    expect(shader.uniforms.groundRainAnimation).toBe(air.weatherAnimation)
    const parts = shader.fragmentShader.split(screenReflectionsGlsl)
    expect(parts).toHaveLength(enabled ? 2 : 1)
    expect(parts[0].includes('#define S3_REFLECTION_MATRIX reflectionReproject')).toBe(enabled)
    for (const [name, uniform] of Object.entries(history.uniforms)) {
      expect(shader.uniforms[name]).toBe(enabled ? uniform : undefined)
    }
  }
  material.dispose()
  history.dispose()
})
