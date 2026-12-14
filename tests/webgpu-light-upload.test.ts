import { expect, test, vi } from 'vitest'
import { batchVolumeUploads } from 'slop3.js/three/volume-uploads'
import { TerrainLighting } from '../src/render/terrain-lighting'

test('changing the graphics profile uploads only the current terrain light field in one write', () => {
  const lighting = new TerrainLighting()
  const field = lighting.uniforms.terrainLightField
  const previous = field.value
  const state = { texture: { format: 'rgba8unorm' }, version: -1 }
  const writeTexture = vi.fn()
  const upload = vi.fn()
  const backend = { isWebGPUBackend: true, updateTexture: upload, get: () => state }
  const detach = batchVolumeUploads(backend, { writeTexture } as unknown as GPUQueue, field)

  lighting.configure(128, 64, true)
  backend.updateTexture(previous, {})
  backend.updateTexture(field.value, { image: field.value.image })
  expect(upload).toHaveBeenCalledExactlyOnceWith(previous, {})
  expect(writeTexture).toHaveBeenCalledExactlyOnceWith({ texture: state.texture }, field.value.image.data!.buffer,
    { offset: 0, bytesPerRow: 512, rowsPerImage: 64 }, { width: 128, height: 64, depthOrArrayLayers: 128 })
  expect(state.version).toBe(field.value.version)
  detach()
  expect(backend.updateTexture).toBe(upload)
})
