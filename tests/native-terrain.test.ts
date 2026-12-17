import { afterEach, expect, test, vi } from 'vitest'
import { TerrainFrame } from '../src/render/native-terrain/frame'
import type { TerrainPass } from '../src/render/native-terrain/program'
import { type LandSection, NativeTerrain } from '../src/render/native-terrain/terrain'

const projection = [.03125, 0, 0, 0, 0, .03125, 0, 0, 0, 0, .03125, 0, 0, 0, 0, 1]
const view = (eye: number) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -eye, 0, 0, 1]

function section(x: number, y = 0): LandSection {
  return { x, y, z: 16, surface: {
    positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
    normals: new Int8Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
    colors: new Uint8Array(9).fill(255),
    uv: new Float32Array([0, 0, 1, 0, 0, 1]),
    indices: new Uint32Array([0, 1, 2]),
    bounds: [[0, 0, 0], [1, 1, 0]],
  } }
}

function fixture() {
  vi.stubGlobal('GPUBufferUsage', { COPY_DST: 8, UNIFORM: 64, STORAGE: 128 })
  vi.stubGlobal('GPUShaderStage', { VERTEX: 1, FRAGMENT: 2 })
  vi.stubGlobal('GPUColorWrite', { ALL: 15 })
  const writes: string[] = [], releases: string[] = [], ranges: number[][] = []
  const device = {
    limits: { maxBindGroups: 4, maxStorageBufferBindingSize: 1 << 27, maxBufferSize: 1 << 28 },
    createBuffer: vi.fn(({ label }: { label: string }) => ({ label, destroy: () => releases.push(label) })),
    createBindGroupLayout: vi.fn(), createPipelineLayout: vi.fn((layout: GPUPipelineLayoutDescriptor) => layout), createShaderModule: vi.fn(),
    createBindGroup: vi.fn(() => ({})), createSampler: vi.fn(() => ({})),
    createRenderPipeline: vi.fn((descriptor: GPURenderPipelineDescriptor) => descriptor),
    queue: {
      writeBuffer(buffer: GPUBuffer, _offset: number, data: Uint32Array | Float32Array, start: number, count: number) {
        writes.push(buffer.label)
        if (buffer.label === 'Mesh ranges') {
          const firstSpan = data[start]
          ranges.push(Array.from(data.subarray(firstSpan, start + count)))
        }
      },
    },
  }
  const encoder = { setBindGroup: vi.fn(), setPipeline: vi.fn(), draw: vi.fn() }
  const pass: TerrainPass = { encoder: encoder as unknown as GPURenderPassEncoder,
    colorFormat: 'rgba16float', depthFormat: 'depth24plus', sampleCount: 1 }
  const texture = () => ({ createView: vi.fn(() => ({})) }) as unknown as GPUTexture
  const images = {
    normals: texture(), emissive: texture(), shadowMap: texture(), lightField: texture(), palette: texture(),
    heights: texture(), albedo: texture(), edges: texture(), blocks: texture(), roof: texture(), floorMap: texture(),
    pattern: texture(), detail: texture(), probe: texture(),
  }
  const textures = { atlas: texture(), images, anisotropy: 1,
    lamps: new Float32Array(260 * 4), lampVersion: 0 }
  const frame = new TerrainFrame()
  frame.camera(projection, view(0))
  const terrain = new NativeTerrain(device as unknown as GPUDevice, '', textures.lamps.length / 4)
  const draw = (sections: LandSection[], shadow = false, minimumHeight = -Infinity) =>
    terrain.draw(pass, sections, frame, shadow ? { ...textures, images: undefined } : textures, minimumHeight)
  return { terrain, frame, textures, draw, writes, releases, ranges, device, encoder }
}

afterEach(() => vi.unstubAllGlobals())

test('out-of-view and submerged sections allocate no page, even at a sub-float camera offset', () => {
  const { frame, draw, writes, encoder, device } = fixture()
  const distant = section(64)
  device.createBuffer.mockClear()
  frame.camera(projection, view(32 - 1e-7))
  expect(draw([distant, section(0, -16)], false, -16)).toBeUndefined()
  expect(writes).toEqual([])
  expect(encoder.draw).not.toHaveBeenCalled()
  expect(device.createBuffer).not.toHaveBeenCalled()
  expect(device.createRenderPipeline).not.toHaveBeenCalled()
  frame.camera(projection, view(32))
  expect(draw([distant])).toEqual({ calls: 1, triangles: 1 })
})

test('visible sections share one draw and changes to their order only update camera and range data', () => {
  const { draw, device, encoder, textures, writes, ranges } = fixture()
  const a = section(0), b = section(16)
  expect(draw([a, section(64), b])).toEqual({ calls: 1, triangles: 2 })
  expect(encoder.draw).toHaveBeenCalledExactlyOnceWith(6)
  expect(writes.filter(name => name === 'Mesh vertices')).toHaveLength(2)
  expect(writes.filter(name => name === 'Mesh indices')).toHaveLength(2)
  expect(writes).toContain('Terrain light sources')
  writes.length = 0
  draw([b, a])
  expect(ranges).toEqual([[3, 0, 6, 0], [3, 3, 6, (-3) >>> 0]])
  expect(writes).toEqual(['Terrain camera', 'Mesh ranges'])
  expect(device.createRenderPipeline).toHaveBeenCalledOnce()
  expect(device.createBindGroup).toHaveBeenCalledTimes(3)
  writes.length = 0
  textures.lampVersion++
  draw([a])
  expect(writes).toEqual(['Terrain camera', 'Terrain light sources', 'Mesh ranges'])
  expect(encoder.draw).toHaveBeenLastCalledWith(3)
})

test('the shadow camera selects its own spans without sampling the depth map it writes', () => {
  const { draw, frame, textures, encoder, writes, ranges, device } = fixture()
  const sections = [section(0), section(64)]
  frame.camera(projection, view(64))
  expect(draw(sections, true)).toEqual({ calls: 1, triangles: 1 })
  expect(writes).not.toContain('Terrain light sources')
  for (const image of Object.values(textures.images)) expect(image.createView).not.toHaveBeenCalled()
  expect(encoder.setBindGroup.mock.calls.map(([slot]) => slot)).toEqual([0, 1])
  frame.camera(projection, view(0))
  draw(sections)
  expect(ranges).toEqual([[3, 0], [3, 3]])
  expect(device.createRenderPipeline.mock.calls.map(([p]) => p.fragment?.entryPoint)).toEqual(['shadowMain', 'fragmentMain'])
  writes.length = 0
  frame.camera(projection, view(64))
  draw(sections, true)
  expect(writes).toEqual(['Terrain camera', 'Mesh ranges'])
  expect(ranges.at(-1)).toEqual([3, 0])
  expect(device.createRenderPipeline).toHaveBeenCalledTimes(2)
})

test('only visible pages draw and removing their last section releases all three storage buffers once', () => {
  const { draw, terrain, releases, encoder } = fixture()
  const a = section(0), b = section(16), large = section(-16)
  large.surface.indices = new Uint32Array(3 * 256 * 1024)
  expect(draw([a, b, large])).toEqual({ calls: 2, triangles: 256 * 1024 + 2 })
  expect(encoder.draw).toHaveBeenCalledTimes(2)
  terrain.remove(a)
  expect(draw([b])).toEqual({ calls: 1, triangles: 1 })
  expect(releases).toEqual([])
  terrain.remove(b)
  terrain.remove(b)
  const storage = ['Mesh vertices', 'Mesh indices', 'Mesh ranges']
  expect([...releases].sort()).toEqual([...storage].sort())
  terrain.dispose()
  expect([...releases].sort()).toEqual([...storage, ...storage, 'Terrain camera', 'Terrain light sources'].sort())
})

test('each graphics mode reuses its own specialized pipeline on return', () => {
  const { draw, frame, device } = fixture()
  const sections = [section(0)]
  for (const mode of ['classic', 'mapped', 'detailed', 'classic'] as const) {
    frame.material = mode
    draw(sections)
  }
  expect(device.createRenderPipeline.mock.calls.map(([p]) => p.fragment?.constants)).toEqual([
    { normalMap: 0, extended: 1 }, { normalMap: 1, extended: 0 }, { normalMap: 1, extended: 1 },
  ])
  expect(device.createBindGroup).toHaveBeenCalledTimes(3)
  draw(sections, true)
  const layouts = device.createRenderPipeline.mock.calls.map(([p]) => p.layout)
  expect(new Set(layouts.slice(0, 3)).size).toBe(1)
  expect(layouts[3]).not.toBe(layouts[0])
  expect(device.createPipelineLayout).toHaveBeenCalledTimes(2)
})

test('replacing the grain texture with a HiRes atlas only rebinds the surface', () => {
  const { draw, frame, device, textures } = fixture()
  const sections = [section(0)]
  frame.material = 'detailed'
  frame.block.set('effects', 1, 256, 0, 0)
  draw(sections)
  device.createBindGroup.mockClear()
  device.createSampler.mockClear()
  const { normals, probe } = textures.images
  const atlas = { createView: vi.fn() }
  textures.images.detail = atlas as unknown as GPUTexture
  draw(sections)
  draw(sections)
  expect(atlas.createView).toHaveBeenCalledOnce()
  expect(normals.createView).toHaveBeenCalledOnce()
  expect(probe.createView).toHaveBeenCalledOnce()
  expect(device.createBindGroup).toHaveBeenCalledOnce()
  expect(device.createSampler).not.toHaveBeenCalled()
  expect(device.createRenderPipeline).toHaveBeenCalledOnce()
})

test('changing atlas filtering keeps the current texture view and the surface group', () => {
  const { draw, device, textures } = fixture()
  const sections = [section(0)]
  draw(sections)
  device.createBindGroup.mockClear()
  device.createSampler.mockClear()
  textures.anisotropy = 8
  draw(sections)
  draw(sections)
  expect(device.createSampler).toHaveBeenCalledTimes(2)
  expect(device.createBindGroup).toHaveBeenCalledOnce()
  expect(textures.atlas.createView).toHaveBeenCalledOnce()
  textures.atlas = { createView: vi.fn() } as unknown as GPUTexture
  draw(sections)
  expect(textures.atlas.createView).toHaveBeenCalledOnce()
  expect(device.createSampler).toHaveBeenCalledTimes(2)
  expect(device.createBindGroup).toHaveBeenCalledTimes(2)
  expect(device.createRenderPipeline).toHaveBeenCalledOnce()
  textures.anisotropy = 1
  draw(sections)
  expect(device.createSampler).toHaveBeenCalledTimes(2)
})
