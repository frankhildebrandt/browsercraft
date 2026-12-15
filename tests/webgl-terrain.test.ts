import { atlasTilesGlsl, tileTintGlsl } from 'slop3.js/webgl/atlas-tiles'
import { flickerEmissionGlsl, flowEmissionGlsl } from 'slop3.js/webgl/emissive-tiles'
import { groundSnowGlsl, snowExposureGlsl } from 'slop3.js/webgl/ground-snow'
import { heightfieldGlsl, heightSlopeGlsl } from 'slop3.js/webgl/heightfield'
import { lightSampleGlsl, lightVolumeGlsl } from 'slop3.js/webgl/light-volume'
import { terrainBlendGlsl, terrainEdgeGlsl, terrainGrainGlsl } from 'slop3.js/webgl/terrain-blend'
import { terrainShadowsGlsl } from 'slop3.js/webgl/terrain-shadows'
import { MeshLambertMaterial, ShaderLib, Texture, Vector3, type WebGLRenderer } from 'three'
import { expect, test } from 'vitest'
import { AlpineRockPalette } from '../src/render/alpine-rock-palette'
import { DetailRange } from '../src/render/detail-range'
import { distantBlockTextures } from '../src/render/distant-block-textures'
import { GroundSnow } from '../src/render/ground-snow'
import { animateLava } from '../src/render/lava'
import { animateFurnaceFire } from '../src/render/liner/furnace-fire'
import { LodCoverage } from '../src/render/lod-coverage'
import { LodGround } from '../src/render/lod-ground'
import { Precipitation } from '../src/render/precipitation'
import { TerrainLighting } from '../src/render/terrain-lighting'
import { MIN_Y } from '../src/world/grid'
import { ATLAS_TILES } from '../src/world/tiles'

function compile(material: MeshLambertMaterial) {
  const shader = { ...ShaderLib.lambert, uniforms: { ...ShaderLib.lambert.uniforms } }
  material.onBeforeCompile(shader as Parameters<typeof material.onBeforeCompile>[0], {} as WebGLRenderer)
  return shader
}

test.each(['voxel', 'terrain', 'structure'] as const)('the sun and %s surface share one elevation map', kind => {
  const ground = new LodGround(new LodCoverage(), new Uint8Array(ATLAS_TILES ** 2 * 3), new DetailRange())
  const material = new MeshLambertMaterial()
  if (kind !== 'structure') ground.apply(material, kind === 'voxel')
  const sun = ground.rayShadows
  sun.apply(material, kind)
  const off = material.customProgramCacheKey()
  expect(compile(material).fragmentShader).not.toContain(terrainShadowsGlsl)
  sun.configure(true)
  expect(material.customProgramCacheKey()).not.toBe(off)
  const { fragmentShader, uniforms } = compile(material)
  expect(fragmentShader.split(heightfieldGlsl)).toHaveLength(2)
  expect(fragmentShader.includes(heightSlopeGlsl)).toBe(kind !== 'structure')
  expect(fragmentShader.indexOf(heightfieldGlsl)).toBeLessThan(fragmentShader.indexOf(terrainShadowsGlsl))
  expect(fragmentShader.includes(terrainEdgeGlsl)).toBe(kind !== 'structure')
  for (const part of [terrainBlendGlsl, terrainGrainGlsl]) expect(fragmentShader.includes(part)).toBe(kind === 'voxel')
  expect(fragmentShader).toContain('directLight.color *= s3TerrainSun')
  expect(uniforms.lodElevation).toBe(ground.uniforms.lodElevation)
  sun.update(new Vector3(0, 1, 0), 1)
  expect(uniforms.rayStrength.value).toBe(0)
  ground.setAppearance({ base: MIN_Y, side: 2, rows: 3, spacing: 4, elevation: new Uint8Array(12), albedo: new Uint8Array(24) })
  sun.update(new Vector3(0, 1, 0), .8)
  expect(uniforms.rayStrength.value).toBe(.8)
  expect(uniforms.rayMapSamples.value.toArray()).toEqual([2, 3])
  expect(uniforms.rayMapSpacing.value).toBe(4)
  sun.configure(false)
  expect(uniforms.rayStrength.value).toBe(0)
  ground.setAppearance()
  expect(material.customProgramCacheKey()).toBe(off)
  material.dispose()
})

test.each([false, true])('distant atlas keeps the rock palette and snow coverage on transitions (%s)', transition => {
  const rock = new AlpineRockPalette(new Uint8Array(ATLAS_TILES ** 2 * 3))
  const material = new MeshLambertMaterial()
  const atlas = new Texture()
  const enabled = { value: true }
  distantBlockTextures(material, atlas, enabled, rock, transition)
  const snow = new GroundSnow(new Precipitation().ground)
  snow.apply(material, transition ? 'transition' : 'construction')
  const { fragmentShader, uniforms } = compile(material)
  for (const source of [atlasTilesGlsl, tileTintGlsl, groundSnowGlsl]) expect(fragmentShader.split(source)).toHaveLength(2)
  expect(fragmentShader).not.toContain(snowExposureGlsl)
  expect(fragmentShader.includes('texel.a < 0.5')).toBe(!transition)
  expect(fragmentShader.includes('* distantTextureWeight')).toBe(transition)
  expect(uniforms.distantBlockAtlas.value).toBe(atlas)
  expect(uniforms.showDistantBlockTextures).toBe(enabled)
  expect(uniforms.groundSnowCover).toBe(snow.cover)
  expect(uniforms.alpineRockLookup).toBe(rock.uniforms.alpineRockLookup)
  atlas.dispose()
  material.dispose()
})

test('the light field and the two atlas animations compose without losing uniforms', () => {
  const material = new MeshLambertMaterial()
  const light = new TerrainLighting()
  const clock = { value: 1.5 }
  const heat = { value: .75 }
  animateLava(material, clock, heat)
  animateFurnaceFire(material, clock)
  light.apply(material)
  const { fragmentShader, uniforms } = compile(material)
  for (const part of [lightSampleGlsl, lightVolumeGlsl, flowEmissionGlsl, flickerEmissionGlsl]) {
    expect(fragmentShader.split(part)).toHaveLength(2)
  }
  expect(fragmentShader.indexOf(lightSampleGlsl)).toBeLessThan(fragmentShader.indexOf(lightVolumeGlsl))
  expect(uniforms.terrainLightField).toBe(light.uniforms.terrainLightField)
  expect(uniforms.lavaClock).toBe(clock)
  expect(uniforms.furnaceClock).toBe(clock)
  expect(uniforms.riftLava).toBe(heat)
  light.uniforms.terrainLightField.value.dispose()
  material.dispose()
})
