import { parallaxGlsl, tangentFrameGlsl } from 'slop3.js/webgl/parallax'
import { microDetailGlsl } from 'slop3.js/webgl/surface-detail'
import { tangentNormalGlsl } from 'slop3.js/webgl/tangent-normal'
import { MeshLambertMaterial, MeshStandardMaterial, ShaderLib, type WebGLRenderer } from 'three'
import { expect, test } from 'vitest'
import { BlockSurfaceDetail } from '../src/render/block-surface-detail'
import {
  HIRES_GRID, HIRES_PADDING, HIRES_UV_SCALE, hiresGutter, hiresSide, hiresStride,
} from '../src/render/materials/hires-layout'
import { hiresPixels } from '../src/render/materials/hires-pixels'
import { ParallaxRelief } from '../src/render/parallax-relief'
import { grainWgsl } from '../src/render/webgpu/relief'

function compile(pbr: boolean) {
  const material = pbr ? new MeshStandardMaterial() : new MeshLambertMaterial()
  const base = pbr ? ShaderLib.standard : ShaderLib.lambert
  const shader = { ...base, uniforms: { ...base.uniforms } }
  const detail = new BlockSurfaceDetail({ bake: hiresPixels })
  detail.apply(material, pbr)
  if (pbr) {
    const relief = new ParallaxRelief()
    relief.apply(material)
    relief.set(true)
  }
  material.onBeforeCompile(shader as Parameters<typeof material.onBeforeCompile>[0], {} as WebGLRenderer)
  return { material, shader, detail }
}

test.each([false, true])('WebGL reuses one sampler for grain and HiRes at the same logical resolution (PBR %s)', pbr => {
  const { material, shader, detail } = compile(pbr)
  const key = material.customProgramCacheKey()
  expect(shader.fragmentShader.match(/uniform sampler2D blockDetail;/g)).toHaveLength(1)
  expect(shader.fragmentShader).toContain('textureSize(blockDetail, 0)')
  expect(shader.fragmentShader.split(microDetailGlsl)).toHaveLength(2)
  for (const hires of [false, true]) {
    detail.select(256, 4, hires)
    expect(shader.uniforms.blockDetail.value).toBe(detail.texture)
    expect(shader.uniforms.blockDetail.value.image.width).toBe(hires ? hiresSide(256) : 256)
    expect(shader.uniforms.blockDetailSize.value).toBe(256)
    expect(material.customProgramCacheKey()).toBe(key)
  }
  detail.select(0, 4)
  expect(shader.uniforms.blockDetailSize.value).toBe(0)
  expect(shader.uniforms.blockDetail.value).toBeNull()
  material.dispose()
})

test('only PBR combines the baked normal and roughness with the parallax-shifted block surface', () => {
  const classic = compile(false)
  const pbr = compile(true)
  const shader = pbr.shader.fragmentShader
  expect(shader).toContain('#define vMapUv parallaxUv')
  for (const source of [tangentFrameGlsl, parallaxGlsl, tangentNormalGlsl]) {
    expect(shader.split(source)).toHaveLength(2)
    expect(classic.shader.fragmentShader).not.toContain(source)
  }
  expect(shader).toContain('s3Parallax(normalMap, rawBlockUv()')
  expect(shader).toContain('s3SurfaceDetail(blockDetail, vMapUv')
  expect(shader).toContain('mix(packedBlockSurface.b, microRoughness, microBlend)')
  expect(classic.shader.fragmentShader).not.toMatch(/microNormal|microRoughness/)
  classic.material.dispose()
  pbr.material.dispose()
})

test('the WebGL and WebGPU gradient scale maps each slot exactly to its unpadded texels', () => {
  const { material, shader } = compile(true)
  for (const source of [shader.fragmentShader, grainWgsl]) {
    expect(source).toContain(`dx * ${HIRES_UV_SCALE}, dy * ${HIRES_UV_SCALE}`)
  }
  for (const size of [256, 512, 1024]) {
    const side = hiresSide(size)
    for (let cell = 0; cell < HIRES_GRID; cell++) {
      const start = (cell / HIRES_GRID + HIRES_PADDING * HIRES_UV_SCALE) * side
      expect(start).toBeCloseTo(cell * hiresStride(size) + hiresGutter(size))
      expect(HIRES_UV_SCALE * side).toBeCloseTo(size)
    }
  }
  material.dispose()
})
