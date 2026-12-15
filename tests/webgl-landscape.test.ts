import { aerialPerspectiveGlsl } from 'slop3.js/webgl/aerial-perspective'
import { fireColorGlsl, fireParticleGlsl } from 'slop3.js/webgl/fire-particles'
import { fireflyGlowGlsl, fireflyLightGlsl } from 'slop3.js/webgl/firefly-light'
import { fireflyMotionGlsl, fireflyPulseGlsl, swarmCellsGlsl } from 'slop3.js/webgl/firefly-motion'
import { groundMistGlsl } from 'slop3.js/webgl/ground-mist'
import { snowExposureGlsl } from 'slop3.js/webgl/ground-snow'
import { torchFlameGlsl, torchGlowGlsl } from 'slop3.js/webgl/torch-flame'
import { windGrassGlsl } from 'slop3.js/webgl/wind-grass'
import { Mesh, ShaderLib, Vector3, type WebGLRenderer } from 'three'
import { expect, test } from 'vitest'
import { makeFogUniforms } from '../src/render/aerial-fog'
import { makeAtmosphere } from '../src/render/environment'
import { FireEffects } from '../src/render/fire-effects'
import { GrassRenderer } from '../src/render/grass'
import { GroundMist } from '../src/render/ground-mist'
import { GroundSnow } from '../src/render/ground-snow'
import { Precipitation } from '../src/render/precipitation'
import { TerrainFog } from '../src/render/terrain-fog'
import { torchFlame } from '../src/render/torch-flame'
import { UnderwaterView } from '../src/render/underwater'
import { Block } from '../src/world/block-ids'
import { GRASS_STRIDE, grassType, growGrass } from '../src/world/grass-data'

test('ground cover selects the blade density, height and shader style at a fixed location', () => {
  function patch(block: number, x = 0) {
    const rows: number[] = []
    growGrass(rows, x, 4, 0, x, 0, grassType[block])
    return rows
  }

  const meadow = patch(Block.Meadow)
  const dry = patch(Block.DryGrass)
  const tropical = patch(Block.JungleSoil)
  const alpine = patch(Block.AlpineTurf)
  expect([meadow, dry, tropical, alpine].map(rows => rows.length / GRASS_STRIDE)).toEqual([8, 4, 8, 8])
  expect([meadow[6], dry[6], tropical[6], alpine[6]]).toEqual([0, 1, 2, 3])
  expect(tropical[3]).toBeCloseTo(meadow[3] * 1.45, 6)
  expect(alpine[3]).toBeCloseTo(meadow[3] * .7, 6)
  expect(patch(Block.DryGrass, 10)).toEqual([])
  expect(patch(Block.Meadow, 10)).toHaveLength(3 * GRASS_STRIDE)
})

test('wind and frost reach the instanced blade shader while terrain fog stays live', () => {
  const rain = new Precipitation()
  const air = makeAtmosphere()
  const mist = new GroundMist(rain.ground, air.mistColor)
  const fog = new TerrainFog(air, new UnderwaterView(), mist)
  const snow = new GroundSnow(rain.ground)
  const grass = new GrassRenderer(snow, fog, rain.fireflies)
  const blades: number[] = []
  growGrass(blades, 2, 4, 7, -30, 23, 3)
  const rows = new Float32Array(blades)
  const blade = grass.create(rows)
  expect(blade.geometry.instanceCount).toBeGreaterThan(0)
  expect(blade.geometry.instanceCount).toBe(rows.length / GRASS_STRIDE)
  expect(blade.geometry.getAttribute('grassRoot').array).toBe(rows)
  expect(blade.geometry.getAttribute('grassRoot').getY(0)).toBeCloseTo(5.004)
  expect(blade.geometry.getAttribute('grassShape').getX(0)).toBeCloseTo(rows[3])
  expect(blade.geometry.getAttribute('grassType').getX(0)).toBe(3)
  const shader = { ...ShaderLib.lambert, uniforms: { ...ShaderLib.lambert.uniforms } }
  blade.material.onBeforeCompile(shader as Parameters<typeof blade.material.onBeforeCompile>[0], {} as WebGLRenderer)
  grass.update(new Vector3(), 17, .8, true, .39, -.7)
  expect(shader.vertexShader.split(windGrassGlsl)).toHaveLength(2)
  expect(shader.uniforms.grassWind.value.toArray()).toEqual([.39, -.7])
  expect(shader.uniforms.grassClock.value).toBe(17)
  expect(shader.uniforms.grassSnowCover).toBe(snow.cover)
  expect(shader.vertexShader.split(snowExposureGlsl)).toHaveLength(2)
  expect(shader.fragmentShader.split(groundMistGlsl)).toHaveLength(2)
  const particles = rain.meshes[0].material
  for (const source of [swarmCellsGlsl, fireflyPulseGlsl]) {
    expect(particles.vertexShader.split(source)).toHaveLength(2)
    expect(shader.fragmentShader.split(source)).toHaveLength(2)
  }
  expect(particles.vertexShader).toContain(fireflyMotionGlsl)
  expect(shader.fragmentShader).toContain(fireflyGlowGlsl)
  expect(shader.fragmentShader).toContain(fireflyLightGlsl)
  expect(particles.uniforms.fireflyClock).toBe(shader.uniforms.fireflyClock)
  expect(particles.vertexShader).not.toContain('fireflyOrigin')
  expect(particles.uniforms).not.toHaveProperty('fireflyOrigin')
  expect(particles.uniforms).not.toHaveProperty('fireflyGlowStrength')
  expect(shader.uniforms.fireflyOrigin).toBe(rain.fireflies.uniforms.fireflyOrigin)
  expect(particles.uniforms.fireflyHabitat.value).toBe(shader.uniforms.groundMistFloor.value)
  expect(shader.fragmentShader.split(aerialPerspectiveGlsl)).toHaveLength(2)
  expect(shader.uniforms.fogUnderwater).toBe(fog.uniforms.fogUnderwater)
  grass.remove(blade)
  blade.geometry.dispose()
  blade.material.dispose()
})

test('fire particles move and fade through fog in the vertex stage, then shade each sprite', () => {
  const fog = makeFogUniforms()
  const { object } = new FireEffects(fog)
  const { vertexShader, fragmentShader, uniforms } = object.material
  expect(vertexShader).toContain(fireParticleGlsl)
  expect(vertexShader).toContain(aerialPerspectiveGlsl)
  expect(uniforms.lowlandDrift).toBe(fog.lowlandDrift)
  expect(uniforms.precipitationHaze).toBe(fog.precipitationHaze)
  expect(fragmentShader).toContain(fireColorGlsl)
  expect(fragmentShader).not.toContain(fireParticleGlsl)
  object.material.dispose()
  object.geometry.dispose()
})

test('the torch uses separate glow and flame programs with the same clock and seed', () => {
  const [halo, flame] = torchFlame(.375).children
  if (!(halo instanceof Mesh && flame instanceof Mesh)) throw new Error('Expected two torch layers')
  expect(halo.material.fragmentShader).toContain(torchGlowGlsl)
  expect(halo.material.fragmentShader).not.toContain(torchFlameGlsl)
  expect(flame.material.fragmentShader).toContain(torchFlameGlsl)
  expect(flame.material.fragmentShader).not.toContain(torchGlowGlsl)
  expect(flame.material.uniforms.time).toBe(halo.material.uniforms.time)
  for (const layer of [halo, flame]) {
    expect(layer.material.uniforms.seed.value).toBe(.375)
    layer.geometry.dispose()
    layer.material.dispose()
  }
})
