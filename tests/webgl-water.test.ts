import { coastDepthGlsl } from 'slop3.js/webgl/coast-depth'
import { oceanGridGlsl, swellFadeGlsl } from 'slop3.js/webgl/ocean-grid'
import { seaPhasesGlsl, seaSlopeGlsl } from 'slop3.js/webgl/ocean-waves'
import { planarReflectionGlsl } from 'slop3.js/webgl/planar-reflection'
import { refractionWindowGlsl } from 'slop3.js/webgl/refraction-window'
import { skyVeilsGlsl, starfieldGlsl } from 'slop3.js/webgl/sky-veils'
import { fallStreakGlsl, shoreFoamGlsl } from 'slop3.js/webgl/shore-foam'
import { waterBodyGlsl, waterOpacityGlsl } from 'slop3.js/webgl/water-absorption'
import { waterFresnelGlsl, waterGlintGlsl } from 'slop3.js/webgl/water-glint'
import { Data3DTexture, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { makeFogUniforms } from '../src/render/aerial-fog'
import { DetailRange } from '../src/render/detail-range'
import { makeAtmosphere, makeSky } from '../src/render/environment'
import { GroundMist } from '../src/render/ground-mist'
import { Precipitation } from '../src/render/precipitation'
import { TerrainLighting } from '../src/render/terrain-lighting'
import { UnderwaterView } from '../src/render/underwater'
import { makeWater } from '../src/render/water'

test('the coast and waves align across stages and share immersion with the sky', () => {
  const air = makeAtmosphere()
  const mist = new GroundMist(new Precipitation().ground, air.mistColor)
  const dive = new UnderwaterView()
  const water = makeWater(air, dive, mist, new TerrainLighting(), new DetailRange(), makeFogUniforms())
  const sky = makeSky(air, dive, mist, {
    cloudNoise: { value: new Data3DTexture() }, solarCloudDeck: { value: new Vector3() },
  })
  for (const part of [coastDepthGlsl, seaPhasesGlsl]) {
    expect(water.vertexShader.split(part)).toHaveLength(2)
    expect(water.fragmentShader.split(part)).toHaveLength(2)
  }
  for (const part of [oceanGridGlsl, swellFadeGlsl]) {
    expect(water.vertexShader.split(part)).toHaveLength(2)
    expect(water.fragmentShader).not.toContain(part)
  }
  for (const part of [seaSlopeGlsl, waterBodyGlsl, waterOpacityGlsl, waterFresnelGlsl, waterGlintGlsl,
    shoreFoamGlsl, fallStreakGlsl, planarReflectionGlsl, refractionWindowGlsl]) {
    expect(water.vertexShader).not.toContain(part)
    expect(water.fragmentShader.split(part)).toHaveLength(2)
  }
  const source = sky.material.fragmentShader
  for (const part of [refractionWindowGlsl, starfieldGlsl, skyVeilsGlsl]) expect(source.split(part)).toHaveLength(2)
  expect(source.indexOf(starfieldGlsl)).toBeLessThan(source.indexOf(skyVeilsGlsl))
  expect(sky.material.uniforms.eyeWaterDepth).toBe(dive.depth)
  expect(water.uniforms.eyeWaterDepth).toBe(dive.depth)
  expect(sky.material.uniforms.waterSkyExposure).toBe(dive.skyOpen)
  water.dispose()
  sky.geometry.dispose()
  sky.material.dispose()
})
