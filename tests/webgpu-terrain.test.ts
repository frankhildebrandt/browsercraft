import {
  Frustum, InterleavedBufferAttribute, Matrix4, Mesh, MeshBasicMaterial, OrthographicCamera, Scene, Vector3, WebGPUCoordinateSystem,
} from 'three'
import type { WebGPURenderer } from 'three/webgpu'
import { expect, test, vi } from 'vitest'
import { PulledGeometry } from 'slop3.js/three/batches'
import { BoxCulling } from 'slop3.js/three/box-culling'
import { StaticDraws } from 'slop3.js/three/static-draws'
import { TerrainGeometry } from 'slop3.js/three/terrain-geometry'
import { WebGpuGeometry } from '../src/render/webgpu/geometry'
import { terrainBatches } from '../src/render/webgpu/terrain-batches'
import { SurfaceBuffer } from '../src/world/mesh/surface-buffer'

function surface() {
  const buffer = new SurfaceBuffer()
  buffer.cuboid(0, 0, 0, [[0, 0, 0], [16, .25, 16]], () => 5)
  const mesh = buffer.pack()!
  return { ...mesh, skylight: new Uint8Array(mesh.positions.length / 3).fill(120) }
}

test('WebGPU pulls terrain vertices by default and leaves direct draws untouched when opted out', () => {
  const finishRender = vi.fn()
  const backend = { finishRender, get: () => ({}) }
  const renderer = { backend } as unknown as WebGPURenderer
  const device = {} as GPUDevice
  const pass = terrainBatches(renderer, device)!
  const slice = pass.storage.get(new TerrainGeometry(surface()), new Matrix4(), new MeshBasicMaterial())!
  expect(slice.page.geometry).toBeInstanceOf(PulledGeometry)
  expect(slice.page.geometry.index).toBeNull()
  pass.dispose()
  expect(terrainBatches(renderer, device, false)).toBeUndefined()
  expect(backend.finishRender).toBe(finishRender)
})

test('pulled terrain pages fall back to Three until the static draw is ready', () => {
  const backend = { finishRender: vi.fn(), get: () => ({}) }
  const renderObject = vi.fn()
  const renderer = { backend, renderObject, info: {} } as unknown as WebGPURenderer
  const draws = new StaticDraws(backend)
  const submit = vi.spyOn(draws, 'submit').mockReturnValueOnce(false).mockReturnValueOnce(true)
  const pass = terrainBatches(renderer, {} as GPUDevice, 'pull', draws)!
  const mesh = new Mesh(new TerrainGeometry(surface()), new MeshBasicMaterial())
  const scene = new Scene(), camera = new OrthographicCamera()
  const lights = {} as Parameters<typeof pass.append>[5]
  const clipping = {} as Parameters<typeof pass.append>[6]
  for (let i = 0; i < 2; i++) {
    expect(pass.append(mesh.geometry, mesh, scene, camera, mesh.material, lights, clipping)).toBe(true)
    pass.flush()
  }
  expect(submit).toHaveBeenCalledTimes(2)
  const [, page, geometry] = submit.mock.calls[0]
  expect(geometry).toBeInstanceOf(PulledGeometry)
  expect(renderObject).toHaveBeenCalledExactlyOnceWith(page, scene, camera, geometry, mesh.material, null, lights, clipping)
  pass.dispose()
  draws.dispose()
})

test.each([false, true])('terrain shares floats and combines packed attributes without changing vertex values (water %s)', water => {
  const mesh = surface()
  const count = mesh.skylight.length
  const source = new TerrainGeometry(water ? { ...mesh, depth: new Float32Array(count).fill(-1.25),
    flow: new Float32Array(count * 3).fill(-.125), swell: new Uint8Array(count).fill(160) } : mesh)
  expect(source.getAttribute('skylight').array).toBe(mesh.skylight)
  expect(source.getAttribute('color').array).toBe(mesh.colors)
  const cache = new WebGpuGeometry()
  const view = cache.get(source)
  const attributes = water ? ['position', 'normal', 'waterDepth', 'waterFlow', 'waterSwell', 'skylight']
    : ['position', 'normal', 'color', 'uv', 'skylight']
  expect(Object.keys(view.attributes).sort()).toEqual([...attributes].sort())
  const vertex = view.getAttribute('normal') as InterleavedBufferAttribute
  expect(vertex).toBeInstanceOf(InterleavedBufferAttribute)
  for (const name of attributes) {
    const value = view.getAttribute(name) as InterleavedBufferAttribute
    const original = source.getAttribute(name)
    if (original.array instanceof Float32Array) expect(value).toBe(original)
    else expect(value.data).toBe(vertex.data)
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < value.itemSize; j++) expect(value.getComponent(i, j)).toBeCloseTo(original.getComponent(i, j), 6)
    }
  }
  expect(view.index).toBe(source.index)
  expect(cache.get(source)).toBe(view)
  expect(source.getAttribute('color').array).toBeInstanceOf(Uint8Array)
  const dispose = vi.spyOn(view, 'dispose')
  source.dispose()
  cache.dispose()
  expect(dispose).toHaveBeenCalledOnce()
})

test('a flat section outside the pass is rejected even when its sphere overlaps, and reappears with the next camera', () => {
  const culling = new BoxCulling()
  const geometry = new TerrainGeometry(surface())
  const mesh = new Mesh(geometry)
  mesh.position.set(-8, 2, -20)
  mesh.updateMatrixWorld()
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 50)
  camera.coordinateSystem = WebGPUCoordinateSystem
  camera.updateProjectionMatrix()
  const frustum = new Frustum().setFromProjectionMatrix(camera.projectionMatrix, camera.coordinateSystem)
  expect(frustum.intersectsObject(mesh)).toBe(true)
  expect(culling.visible(mesh, geometry, camera, 1)).toBe(false)
  camera.position.y = 1.1
  camera.updateMatrixWorld()
  expect(culling.visible(mesh, geometry, camera, 2)).toBe(true)
  expect(geometry.boundingBox!.min.y).toBe(0)
  mesh.position.y = 4
  mesh.updateMatrixWorld()
  expect(culling.visible(mesh, geometry, camera, 2)).toBe(false)
  const replacement = new TerrainGeometry(surface())
  replacement.boundingBox!.translate(new Vector3(0, -2, 0))
  expect(culling.visible(mesh, replacement, camera, 2)).toBe(true)
})
