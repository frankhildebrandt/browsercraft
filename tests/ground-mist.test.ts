import { Color, MeshLambertMaterial, ShaderLib, UniformsUtils, Vector2 } from 'three'
import { expect, test, vi } from 'vitest'
import { BiomeLook } from '../src/render/biome-look'
import { DistantLights } from '../src/render/distant-lights'
import { makeAtmosphere } from '../src/render/environment'
import { FireEffects } from '../src/render/fire-effects'
import { GroundMist, groundMistStrength } from '../src/render/ground-mist'
import { MistFloor } from '../src/render/mist-floor'
import { Precipitation } from '../src/render/precipitation'
import { TerrainFog } from '../src/render/terrain-fog'
import { UnderwaterView } from '../src/render/underwater'
import { weatherRange } from '../src/render/view-range'
import { Block } from '../src/world/block-ids'
import { AREA, HEIGHT, columnIndex } from '../src/world/grid'
import { World } from '../src/world/world'

test('ground mist follows weather density and shares the precipitation grid origin', () => {
  expect(groundMistStrength(0)).toBe(0)
  expect(groundMistStrength(.28)).toBeLessThan(groundMistStrength(.67))
  expect(groundMistStrength(.86)).toBe(1)
  const precipitation = new Precipitation()
  const mist = new GroundMist(precipitation.ground, { value: new Color() })
  expect(mist.uniforms.groundMistFloor).toBe(precipitation.ground.mistFloor)
  expect(mist.uniforms.groundMistOrigin).toBe(precipitation.ground.rainOrigin)
  mist.update(.7, -3, 2, 3)
  const drift = mist.uniforms.groundMistDrift.value
  expect(drift).toBeInstanceOf(Vector2)
  expect(drift.x).toBeLessThan(0)
  expect(drift.y).toBeGreaterThan(0)
  expect(mist.uniforms.groundMistSteps.value).toBe(3)
})

test('fog in dry biomes opens a longer view while damp biomes carry more low mist', () => {
  const look = new BiomeLook()
  look.update('gipsduenen', 1)
  const dry = look.fogDensity(.86, 12)
  const dryLayer = look.groundMist()
  look.update('nebelwald', 1)
  const wet = look.fogDensity(.86, 12)
  expect(dry).toBeLessThan(wet)
  expect(look.groundMist()).toBeGreaterThan(dryLayer)
  expect(look.fogDensity(.86, 500)).toBeLessThan(wet)
  expect(weatherRange(120, 1600, dry).far).toBeGreaterThan(weatherRange(120, 1600, wet).far)
})

test('fire and distant lights share the current atmospheric range and ground layer', () => {
  const atmosphere = makeAtmosphere()
  const mist = new GroundMist(new Precipitation().ground, atmosphere.mistColor)
  const fog = new TerrainFog(atmosphere, new UnderwaterView(), mist)
  const fire = new FireEffects(fog.uniforms)
  const lights = new DistantLights(fog.uniforms)
  fog.update(16, 147, .21, false, .24, 40, -20)
  for (const main of [fire, lights]) {
    const { fogDistances, lowlandMist, viewerExposure } = main.object.material.uniforms
    expect(fogDistances).toBe(fog.uniforms.fogDistances)
    expect(fogDistances.value.toArray()).toEqual([16, 147])
    expect(lowlandMist.value).toBe(.24)
    expect(viewerExposure.value).toBe(.21)
  }
})

test('mist and fireflies use the natural floor under trees and avoid building interiors', () => {
  const world = new World('mist-floor', 'temperate:Test')
  const mist = new MistFloor(1)
  const x = 6, z = 4
  const ground = 1 + Math.max(world.terrain.surface(x, z), world.terrain.waterlineAt(x, z))
  const roof = ground + 6
  const data = new Uint16Array(AREA * roof)
  data[columnIndex(x, ground - 1, z)] = Block.Stone
  data[columnIndex(x, roof - 1, z)] = Block.Leaves
  const revision = world.request(0, 0).revision
  world.acceptData(0, 0, revision, data, null)

  mist.write(0, world, x, z, roof, true)
  expect(mist.texture.image.data?.[0]).toBe(ground)
  expect(mist.texture.image.data?.[1]).toBe(1)
  expect(world.set(x, roof - 1, z, Block.Stone)).toBe(true)
  mist.write(0, world, x, z, roof, true)
  expect(mist.texture.image.data?.[0]).toBe(HEIGHT)
  expect(mist.texture.image.data?.[1]).toBe(0)
  expect(world.set(x, roof - 1, z, Block.Air)).toBe(true)
  mist.write(0, world, x, z, ground, true)
  expect(mist.texture.image.data?.[1]).toBe(.25)
  expect(world.set(x, ground - 1, z, Block.Water)).toBe(true)
  mist.write(0, world, x, z, ground, true)
  expect(mist.texture.image.data?.[1]).toBe(0)
})

test('mist reuses the rain column and drops it when the world unloads it', () => {
  const world = new World('mist-reload', 'temperate:Test', [], undefined, false)
  const mist = new MistFloor(1)
  const x = -2, z = -4
  const ground = 1 + Math.max(world.terrain.surface(x, z), world.terrain.waterlineAt(x, z))
  const column = world.request(-1, -1)
  const data = new Uint16Array(AREA * ground).fill(Block.Stone)
  world.acceptData(-1, -1, column.revision, data, null, new Map())
  const ceiling = world.precipitationCeiling(x, z)
  const lookup = vi.spyOn(world.columns, 'get')
  mist.write(0, world, x, z, ceiling)
  expect(mist.data[0]).toBe(ground)
  expect(lookup).not.toHaveBeenCalled()
  lookup.mockRestore()
  world.remove(-1, -1)
  mist.write(0, world, x, z, ceiling)
  expect(mist.data[0]).toBe(HEIGHT)
  mist.texture.dispose()
})

test('terrain fog hands the post pipeline the surface share in front of the haze only when asked', () => {
  const atmosphere = makeAtmosphere()
  const mist = new GroundMist(new Precipitation().ground, atmosphere.mistColor)
  const fog = new TerrainFog(atmosphere, new UnderwaterView(), mist)
  const material = new MeshLambertMaterial()
  fog.apply(material, true, true)
  const { vertexShader, fragmentShader, uniforms } = ShaderLib.lambert
  const shader = { vertexShader, fragmentShader, uniforms: UniformsUtils.clone(uniforms) }
  material.onBeforeCompile(shader as never, undefined as never)
  expect(shader.fragmentShader).toContain('if (fogSurfaceAlpha) gl_FragColor.a = fogSurface;')
  expect(shader.fragmentShader.indexOf('gl_FragColor.a = fogSurface')).toBeLessThan(
    shader.fragmentShader.indexOf('#include <tonemapping_fragment>'))
  const flag = (shader.uniforms as unknown as Record<string, { value: boolean }>).fogSurfaceAlpha
  expect(flag.value).toBe(false)
  fog.separateSurface(true)
  expect(flag.value).toBe(true)
})
