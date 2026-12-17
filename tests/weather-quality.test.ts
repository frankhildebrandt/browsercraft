import { expect, test } from 'vitest'
import { DepthTexture, DirectionalLight, LessEqualCompare, Vector3, WebGLRenderTarget } from 'three'
import { CloudDecks } from 'slop3.js/animation/cloud-decks'
import { Precipitation } from '../src/render/precipitation'
import { MAX_VOLUME_STEPS } from 'slop3.js/webgl/volume-fog'
import { VolumetricFog } from 'slop3.js/three/volume-fog'
import { weatherProfiles } from '../src/render/weather-quality'
import { clearWeather } from '../src/world/weather'
import type { World } from '../src/world/world'

test('weather shifts the lower cloud deck and can build cloud cover through 1,000 meters', () => {
  const [fair, high] = new CloudDecks().sample({ ...clearWeather, cloud: .37 })
  const [storm, upperStorm] = new CloudDecks().sample({ ...clearWeather, cloud: 1, rain: .84, storms: .91 })
  expect(storm.base).toBeLessThan(fair.base - 150)
  expect(storm.thickness).toBeGreaterThan(fair.thickness)
  for (const layer of [high, upperStorm]) {
    expect(layer.base).toBeLessThan(1000)
    expect(layer.base + layer.thickness).toBeGreaterThan(1000)
  }
})

test('higher precipitation stages increase the rain budget and hide effects under water', () => {
  const precipitation = new Precipitation()
  const world = { precipitationCeiling: () => 32 } as unknown as World
  const eye = new Vector3(0, 35, 0)
  const rain = { ...clearWeather, rain: 1 }
  const counts = Object.values(weatherProfiles).map(profile => {
    precipitation.update(eye, 1, 1, 0, 0, rain, 1, true, profile, false, world)
    return precipitation.count
  })
  expect(counts[0]).toBe(2900)
  expect(counts[1]).toBeGreaterThan(counts[0])
  expect(counts[2]).toBeGreaterThan(counts[1])
  precipitation.update(eye, 1, 1, 0, 0, rain, 1, true, weatherProfiles.ultra, true, world)
  expect(precipitation.count).toBe(0)
  precipitation.update(eye, 1, 1, 0, 0, clearWeather, 1, true, weatherProfiles.ultra, false, world)
  expect(precipitation.count).toBe(0)
})

test('volumetric fog has a bounded sample budget and Normal uses the existing mist', () => {
  const fog = new VolumetricFog()
  fog.update(weatherProfiles.normal.volumeSteps, 1)
  expect(fog.uniforms.volumeFogSteps.value).toBe(0)
  fog.update(weatherProfiles.high.volumeSteps, .7)
  expect(fog.uniforms.volumeFogSteps.value).toBeGreaterThan(0)
  expect(fog.uniforms.volumeFogSteps.value).toBeLessThan(weatherProfiles.ultra.volumeSteps)
  fog.update(weatherProfiles.ultra.volumeSteps, 0)
  expect(fog.uniforms.volumeFogSteps.value).toBe(MAX_VOLUME_STEPS)
  expect(fog.uniforms.volumeFogExposure.value).toBe(0)
})

test('fog always binds a valid comparison texture, even without sunlight shadows', () => {
  const fog = new VolumetricFog()
  const sun = new DirectionalLight()
  const { volumeShadowMap, volumeHasShadow } = fog.uniforms
  const placeholder = volumeShadowMap.value
  expect(placeholder).toBeInstanceOf(DepthTexture)
  expect(placeholder.compareFunction).toBe(LessEqualCompare)
  expect(placeholder.version).toBeGreaterThan(0)

  sun.castShadow = true
  fog.light(sun, sun.position, 1)
  expect(volumeShadowMap.value).toBe(placeholder)
  expect(volumeHasShadow.value).toBe(false)

  const depthTexture = new DepthTexture(2, 2)
  depthTexture.compareFunction = LessEqualCompare
  sun.shadow.map = new WebGLRenderTarget(2, 2, { depthTexture })
  fog.light(sun, sun.position, 1)
  expect(volumeShadowMap.value).toBe(depthTexture)
  expect(volumeHasShadow.value).toBe(true)

  sun.castShadow = false
  fog.light(sun, sun.position, 1)
  expect(volumeShadowMap.value).toBe(placeholder)
  expect(volumeHasShadow.value).toBe(false)
})
