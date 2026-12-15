import { contactShadowsGlsl, screenNoiseGlsl, viewDepthGlsl } from 'slop3.js/webgl/contact-shadows'
import { depthNormalsGlsl, depthNormalAtGlsl } from 'slop3.js/webgl/depth-normals'
import { bounceCompositeGlsl, indirectLightGlsl } from 'slop3.js/webgl/indirect-light'
import { volumeMarchGlsl, volumePhaseGlsl } from 'slop3.js/webgl/volumetric-light'
import { Matrix4, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { IndirectLight } from '../src/render/post/indirect-light'
import { ScreenShading } from '../src/render/post/screen-shading'
import { VolumetricLight } from '../src/render/post/volumetric-light'
import { capturePost } from './post-capture'

test('contact shadows reuse scene depth and can run alongside ambient occlusion', () => {
  const { view, input, output, depth, gl, draws } = capturePost()
  view.sunStrength = .6
  const shading = new ScreenShading(view)
  expect(shading.configure(false, false)).toBe(false)
  expect(shading.configure(true, true)).toBe(true)
  shading.render(gl, input, depth, output)
  shading.configure(false, true)
  shading.render(gl, input, null, output)
  const [both, contact] = draws
  expect(both.defines).toEqual({ USE_OCCLUSION: '', USE_CONTACT: '' })
  expect(contact.defines).toEqual({ USE_CONTACT: '' })
  expect(contact.values.tDepth).toBe(depth)
  expect(contact.values.sunStrength).toBe(.6)
  expect(contact.source).toContain(screenNoiseGlsl)
  expect(contact.source).toContain(depthNormalsGlsl)
  expect(contact.source).toContain(contactShadowsGlsl)
  expect(contact.source.split(viewDepthGlsl)).toHaveLength(2)
  shading.dispose()
})

test('indirect light gathers once at half size, then composites over the original color', () => {
  const { view, input, output, depth, gl, draws } = capturePost()
  const indirect = new IndirectLight(view)
  indirect.setSize(output.width, output.height)
  indirect.render(gl, 'strong', input, output)
  const [gather, blend] = draws
  expect(gather.source).toContain(depthNormalsGlsl)
  expect(gather.source).toContain(depthNormalAtGlsl)
  expect(gather.source).toContain(indirectLightGlsl)
  expect(gather.source.split(viewDepthGlsl)).toHaveLength(2)
  expect(gather.values.tDepth).toBe(depth)
  expect(gather.output?.image).toMatchObject({ width: 240, height: 135 })
  expect(blend.source).toContain(bounceCompositeGlsl)
  expect(blend.values.tBounce).toBe(gather.output)
  expect(blend.values.tColor).toBe(input)
  expect(blend.values.strength).toBe(2.6)
  expect(blend.output).toBe(output.texture)
  indirect.dispose()
})

test('volumetric light releases the shadow sampler when switching to clear sunlight', () => {
  const { view, input, output, depth, gl, draws } = capturePost()
  const fog = new VolumetricLight(view)
  const sun = new Vector3(0, 1, 0)
  fog.setSize(output.width, output.height)
  fog.render(gl, 'dense', { map: depth, matrix: new Matrix4() }, sun, 1, input, output)
  fog.render(gl, 'on', null, sun, 0, input, output)
  const [shadowed, blend, clear] = draws
  expect(shadowed.source).toContain(volumePhaseGlsl)
  expect(shadowed.source).toContain(volumeMarchGlsl)
  expect(shadowed.defines).toEqual({ USE_SUN_SHADOW: '' })
  expect(shadowed.source).toContain('#define S3_VOLUME_VISIBILITY sunVisibility')
  expect(shadowed.values.sunShadow).toBe(depth)
  expect(shadowed.values.density).toBeCloseTo(.044)
  expect(blend.values.tHaze).toBe(shadowed.output)
  expect(clear.defines).toEqual({})
  expect(clear.values.sunShadow).toBeNull()
  expect(clear.values.density).toBe(.0045)
  fog.dispose()
})
