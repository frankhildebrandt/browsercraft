import { cloudDensityGlsl, cloudFieldGlsl, cloudMarchGlsl, cloudProfileGlsl } from 'slop3.js/webgl/volumetric-clouds'
import {
  flurryMotionGlsl, flurryShapeGlsl, flurrySpriteGlsl, precipitationMotionGlsl, precipitationShapeGlsl, weatherWrapGlsl,
} from 'slop3.js/webgl/weather-particles'
import { LinearFilter, RedFormat, RepeatWrapping } from 'three'
import { expect, test } from 'vitest'
import { makeAtmosphere } from '../src/render/environment'
import { Precipitation } from '../src/render/precipitation'
import { VolumetricClouds } from '../src/render/volumetric-clouds'
import { WeatherWonders } from '../src/render/weather-wonders'

test('the cloud deck and sunlight share a repeating field and the same atmosphere', () => {
  const air = makeAtmosphere()
  const clouds = new VolumetricClouds(air)
  const { material } = clouds.sample
  const { fragmentShader, uniforms } = material
  let previous = -1
  for (const source of [cloudProfileGlsl, cloudDensityGlsl, cloudFieldGlsl, cloudMarchGlsl]) {
    expect(fragmentShader.split(source)).toHaveLength(2)
    const index = fragmentShader.indexOf(source)
    expect(index).toBeGreaterThan(previous)
    previous = index
  }
  expect(uniforms.cloudNoise.value).toBe(clouds.texture)
  expect(uniforms.worldSunDirection).toBe(air.worldSunDirection)
  expect(uniforms.cloudDrift).toBe(air.cloudDrift)
  expect(clouds.texture).toMatchObject({
    format: RedFormat, wrapS: RepeatWrapping, wrapT: RepeatWrapping, wrapR: RepeatWrapping,
    minFilter: LinearFilter, magFilter: LinearFilter, image: { width: 64, height: 64, depth: 64 },
  })
  material.dispose()
})

test('ordinary and rare precipitation share one roof and keep motion out of the fragment stage', () => {
  const precipitation = new Precipitation()
  const wonders = new WeatherWonders(precipitation.ground)
  const roof = precipitation.ground.rainCeiling
  for (const { material, geometry } of [...precipitation.meshes, ...wonders.meshes]) {
    const { fragmentShader, vertexShader, uniforms } = material
    const rare = !!uniforms.rainCeiling
    expect((uniforms.rainCeiling ?? uniforms.roof).value).toBe(roof.value)
    expect(vertexShader.split(weatherWrapGlsl)).toHaveLength(2)
    expect(vertexShader.includes(precipitationMotionGlsl)).toBe(!rare)
    for (const part of [flurryMotionGlsl, flurrySpriteGlsl]) expect(vertexShader.includes(part)).toBe(rare)
    expect(fragmentShader.includes(flurryShapeGlsl)).toBe(rare)
    expect(fragmentShader.includes(precipitationShapeGlsl)).toBe(!rare)
    expect(fragmentShader).not.toContain(weatherWrapGlsl)
    material.dispose()
    geometry.dispose()
  }
  roof.value.dispose()
})
