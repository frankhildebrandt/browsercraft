import { DirectionalLight, ShaderMaterial } from 'three'
import { MeshBasicNodeMaterial } from 'three/webgpu'
import type { Node } from 'three/webgpu'
import { expect, test, vi } from 'vitest'
import { DirectionalShadows } from 'slop3.js/three/directional-shadows'
import { makeFogUniforms } from '../src/render/aerial-fog'
import { UnderwaterView } from '../src/render/underwater'
import { makeAtmosphere } from '../src/render/environment'
import { GroundMist } from '../src/render/ground-mist'
import { Precipitation } from '../src/render/precipitation'
import { VolumetricClouds } from '../src/render/volumetric-clouds'
import { WeatherWonders } from '../src/render/weather-wonders'
import { WebGpuWeather } from '../src/render/webgpu/weather'
import { skyMaterial } from '../src/render/webgpu/sky'

function fixture() {
  const air = makeAtmosphere()
  const precipitation = new Precipitation()
  const wonders = new WeatherWonders(precipitation.ground)
  const groundMist = new GroundMist(precipitation.ground, air.mistColor)
  const clouds = new VolumetricClouds(air)
  const shadows = new DirectionalShadows(new DirectionalLight())
  const fog = makeFogUniforms(), underwater = new UnderwaterView()
  const weather = new WebGpuWeather({ precipitation, wonders, clouds, groundMist, fog, underwater, atmosphere: air }, shadows)
  return { weather, precipitation, wonders, clouds, air, shadows, fog, underwater }
}

function inputs(root: Node) {
  const values = new Set<unknown>()
  root.traverse(node => {
    if ('value' in node) values.add(node.value)
    if ('object' in node) values.add(node.object)
  })
  return values
}

test('the ten weather layers reuse the wind, animation clock, blending and roof of the live scene', () => {
  const { weather, precipitation, wonders } = fixture()
  for (const { material } of [...precipitation.meshes, ...wonders.meshes]) {
    const gpu = weather.material(material)!
    const values = inputs(gpu.vertexNode!)
    for (const source of [material.uniforms.clock, material.uniforms.wind, precipitation.ground.rainCeiling.value]) {
      expect(values.has(source)).toBe(true)
    }
    expect(gpu.blending).toBe(material.blending)
    expect(gpu.depthWrite).toBe(false)
    expect(gpu.transparent).toBe(true)
    expect(gpu.fragmentNode).toBeTruthy()
  }
  expect(weather.material(new ShaderMaterial())).toBeUndefined()
  weather.dispose()
})

test('cloud volumes are depth tested and release only WebGPU resources', () => {
  const { weather, clouds } = fixture()
  const source = clouds.sample.material
  const gpu = weather.material(source)!
  expect(weather.material(source)).toBe(gpu)
  expect(inputs(gpu.fragmentNode!).has(clouds.texture)).toBe(true)
  expect(gpu.depthNode).toBeTruthy()
  const dispose = vi.spyOn(gpu, 'dispose')
  const texture = vi.spyOn(clouds.texture, 'dispose')
  weather.dispose()
  expect(dispose).toHaveBeenCalledOnce()
  expect(texture).not.toHaveBeenCalled()
  texture.mockRestore()
})

test('mist follows the natural floor on both sky and surfaces and the sky follows optical phenomena', () => {
  const { weather, air, precipitation, shadows, fog, underwater } = fixture()
  const sky = skyMaterial(air, underwater)
  const land = new MeshBasicNodeMaterial()
  sky.outputNode = weather.skyMist
  weather.applyMist(true, land)
  expect(land.fog).toBe(false)
  expect(inputs(sky.outputNode!).has(precipitation.ground.mistFloor.value)).toBe(true)
  const mist = inputs(land.outputNode!)
  for (const source of [precipitation.ground.mistFloor.value, shadows.depth, shadows.matrix, fog.fogDistances.value, fog.lowlandDrift.value]) {
    expect(mist.has(source)).toBe(true)
  }
  const values = inputs(sky.colorNode!)
  for (const source of [air.rainbow, air.halo, air.sheetLightning, air.stormFlash, air.lightningHeading]) {
    expect(values.has(source)).toBe(true)
  }
  sky.dispose()
  land.dispose()
  weather.dispose()
})
