import { BufferGeometry, InstancedBufferAttribute, MeshLambertMaterial } from 'three'
import { expect, test, vi } from 'vitest'
import { WebGpuGeometry } from '../src/render/webgpu/geometry'

test('static forest matrices share storage across camera passes without replacing the WebGL attribute', () => {
  const cache = new WebGpuGeometry()
  const source = new InstancedBufferAttribute(new Float32Array(32), 16)
  const model = new BufferGeometry()
  const first = cache.get(model)
  const material = new MeshLambertMaterial()
  const dispose = vi.spyOn(material, 'dispose')
  const backend = { get: () => ({ buffer: {} }), destroyAttribute: vi.fn() }
  const view = cache.treeMatrices(source, first, material, backend)
  expect(view.isStorageInstancedBufferAttribute).toBe(true)
  expect(view.array).toBe(source.array)
  expect(view.count).toBe(2)
  expect(cache.treeMatrices(source, first, material, backend)).toBe(view)
  const second = cache.get(new BufferGeometry())
  const other = cache.treeMatrices(new InstancedBufferAttribute(source.array.slice(), 16), second, material, backend)
  expect(other).not.toBe(view)
  expect(source).not.toHaveProperty('isStorageInstancedBufferAttribute')
  model.dispose()
  expect(backend.destroyAttribute).toHaveBeenCalledExactlyOnceWith(view)
  expect(dispose).not.toHaveBeenCalled()
  cache.dispose()
  expect(backend.destroyAttribute).toHaveBeenCalledTimes(2)
  expect(backend.destroyAttribute).toHaveBeenLastCalledWith(other)
  expect(dispose).toHaveBeenCalledOnce()
})
