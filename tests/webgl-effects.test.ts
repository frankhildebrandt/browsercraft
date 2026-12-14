import { MeshLambertMaterial, MeshStandardMaterial, ShaderLib, type WebGLRenderer } from 'three'
import { cloudDensityGlsl, cloudProfileGlsl } from 'slop3.js/webgl/cloud-density'
import { analogFilmGlsl, bleachBypassGlsl, nordicFilmGlsl, tealOrangeGlsl } from 'slop3.js/webgl/film-stock'
import { solarDiscGlsl } from 'slop3.js/webgl/solar-disc'
import { solarEclipseGlsl } from 'slop3.js/webgl/solar-eclipse'
import { skyNoiseGlsl } from 'slop3.js/webgl/sky-noise'
import { causticsGlsl } from 'slop3.js/webgl/caustics'
import { expect, test } from 'vitest'
import { cloudVolumeFragment } from '../src/render/cloud-volumes-shader'
import { makeAtmosphere, makeSky } from '../src/render/environment'
import { GroundMist } from '../src/render/ground-mist'
import { filmLookShader, type FilmLook } from '../src/render/post/film-looks'
import { Precipitation } from '../src/render/precipitation'
import { UnderwaterView } from '../src/render/underwater'
import { VolumetricClouds } from '../src/render/volumetric-clouds'
import { applyWaterLighting } from '../src/render/water-caustics'

test('the sky and the cloud volume each declare one shared density field', () => {
  const air = makeAtmosphere()
  const clouds = new VolumetricClouds(air)
  const mist = new GroundMist(new Precipitation().ground, air.mistColor)
  const sky = makeSky(air, new UnderwaterView(), mist, clouds.sunlight)
  const { fragmentShader, uniforms } = sky.material
  expect(uniforms.cloudNoise).toBe(clouds.sunlight.cloudNoise)
  for (const part of [skyNoiseGlsl, solarDiscGlsl, solarEclipseGlsl]) {
    expect(fragmentShader.split(part)).toHaveLength(2)
  }
  for (const source of [fragmentShader, cloudVolumeFragment]) {
    expect(source.split(cloudProfileGlsl)).toHaveLength(2)
    expect(source.split(cloudDensityGlsl)).toHaveLength(2)
    expect(source.match(/uniform highp sampler3D cloudNoise;/g)).toHaveLength(1)
  }
  sky.material.dispose()
  sky.geometry.dispose()
})

const stocks: Record<Exclude<FilmLook, 'off'>, string> = {
  analog: analogFilmGlsl, bleach: bleachBypassGlsl, nordic: nordicFilmGlsl, tealOrange: tealOrangeGlsl,
}

test.each(['off', 'analog', 'bleach', 'nordic', 'tealOrange'] as const)('compile only the selected film stock for %s', look => {
  const source = filmLookShader(look)
  const selected = Object.entries(stocks).filter(([, shader]) => source.includes(shader))
  expect(selected.map(([key]) => key)).toEqual(look === 'off' ? [] : [look])
  if (look === 'off') expect(source).toContain('return color;')
})

test.each([false, true])('water lighting shares live uniforms and runs before opaque output (PBR %s)', pbr => {
  const material = pbr ? new MeshStandardMaterial() : new MeshLambertMaterial()
  const water = new UnderwaterView()
  const air = makeAtmosphere()
  applyWaterLighting(material, water, air)
  const base = pbr ? ShaderLib.standard : ShaderLib.lambert
  const shader = { ...base, uniforms: { ...base.uniforms } }
  material.onBeforeCompile(shader as Parameters<typeof material.onBeforeCompile>[0], {} as WebGLRenderer)
  expect(shader.uniforms.waterLightClock).toBe(air.clock)
  expect(shader.uniforms.waterLightStrength).toBe(water.sunlight)
  expect(shader.fragmentShader.split(causticsGlsl)).toHaveLength(2)
  expect(shader.fragmentShader).toMatch(/outgoingLight \+= s3CausticLight\([\s\S]*#include <opaque_fragment>/)
  material.dispose()
})
