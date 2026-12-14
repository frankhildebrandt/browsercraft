import { RenderPipelines, type PipelineTarget } from 'slop3.js/webgpu/render-pipelines'
import { TextureBindings, type TextureResources } from 'slop3.js/webgpu/texture-bindings'
import { frameLayout, type TerrainFrame } from './frame'
import { terrainShader } from './shader'

export interface TerrainPass extends Required<PipelineTarget> {
  encoder: GPURenderPassEncoder
}

export interface TerrainTextures {
  atlas: GPUTexture
  anisotropy: number
  /** Shadow draws omit all surface inputs, including the depth map being written. */
  images: TextureResources<typeof channels> | undefined
  lamps: Float32Array<ArrayBuffer>
  lampVersion: number
}

const channels = {
  normals: '2d', emissive: '2d', shadowMap: 'depth', lightField: '3d', palette: 'unfilterable-float',
  heights: '2d', albedo: '2d', edges: '2d', blocks: 'unfilterable-float', roof: 'unfilterable-float',
  floorMap: 'unfilterable-float', pattern: '2d', detail: '2d', probe: 'cube',
} as const

function atlasFilters(device: GPUDevice, anisotropy: number) {
  const filter = { magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', maxAnisotropy: anisotropy } as const
  return {
    atlasSampler: device.createSampler(filter),
    detailSampler: device.createSampler({ ...filter, addressModeU: 'repeat', addressModeV: 'repeat' }),
    glowSampler: device.createSampler({ ...filter, maxAnisotropy: 4 }),
  }
}

function terrainPipelines(device: GPUDevice, module: GPUShaderModule, camera: GPUBindGroupLayout,
  page: GPUBindGroupLayout, surface: GPUBindGroupLayout) {
  const depthLayout = device.createPipelineLayout({ bindGroupLayouts: [camera, page] })
  const surfaceLayout = device.createPipelineLayout({ bindGroupLayouts: [camera, page, surface] })
  return new RenderPipelines(device, (mode: TerrainFrame['material'] | 'shadow') => {
    const shadow = mode === 'shadow'
    return {
      label: 'Native terrain ' + mode,
      layout: shadow ? depthLayout : surfaceLayout,
      vertex: { module, entryPoint: 'vertexMain' },
      fragment: { module, entryPoint: shadow ? 'shadowMain' : 'fragmentMain',
        constants: shadow ? undefined : { normalMap: Number(mode !== 'classic'), extended: Number(mode !== 'mapped') } },
      color: { writeMask: shadow ? 0 : GPUColorWrite.ALL },
      primitive: { cullMode: shadow ? 'none' : 'back' },
      depthStencil: { depthWriteEnabled: true, depthCompare: 'less-equal' },
    }
  })
}

/** The shadow pipeline only binds the camera, atlas and page. Sampling its own depth attachment is invalid. */
export class TerrainProgram {
  private readonly frame
  private readonly lamps
  private readonly camera
  private readonly surface
  private readonly pipelines
  private filters?: ReturnType<typeof atlasFilters>
  private anisotropy = 0
  private readonly samplers
  private lampVersion = -1

  constructor(private readonly device: GPUDevice, shared: string, lightVectors: number,
    pageLayout: GPUBindGroupLayout, vertices: string) {
    const usage = GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    this.frame = device.createBuffer({ label: 'Terrain camera', size: frameLayout.byteLength, usage })
    this.lamps = device.createBuffer({ label: 'Terrain light sources', size: lightVectors * 16, usage })
    this.camera = new TextureBindings(device, { uniform: this.frame, bindings: {
      paintAtlas: '2d', atlasSampler: 'sampler', detailSampler: 'sampler', glowSampler: 'sampler',
    } })
    this.surface = new TextureBindings(device, { group: 2, uniform: this.lamps, bindings: {
      shadowSampler: 'comparison', linearSampler: 'sampler', repeatSampler: 'sampler', ...channels,
    } })
    const filtering = { minFilter: 'linear', magFilter: 'linear', mipmapFilter: 'linear' } as const
    this.samplers = {
      shadowSampler: device.createSampler({ ...filtering, compare: 'less-equal' }),
      linearSampler: device.createSampler(filtering),
      repeatSampler: device.createSampler({ ...filtering, addressModeU: 'repeat', addressModeV: 'repeat' }),
    }
    const bindings = this.camera.wgsl + '\n' + this.surface.wgsl
    const module = device.createShaderModule({ label: 'Native terrain', code: terrainShader(bindings, shared, lightVectors, vertices) })
    this.pipelines = terrainPipelines(device, module, this.camera.layout, pageLayout, this.surface.layout)
  }

  /** Render passes submit separately, so camera updates can safely reuse one buffer between passes. */
  bind(pass: TerrainPass, frame: TerrainFrame, textures: TerrainTextures) {
    const { device } = this
    const { atlas, anisotropy, lamps, lampVersion, images } = textures
    device.queue.writeBuffer(this.frame, 0, frame.block.data)
    if (!this.filters || this.anisotropy !== anisotropy) {
      this.filters = atlasFilters(device, anisotropy)
      this.anisotropy = anisotropy
    }
    const { encoder } = pass
    encoder.setPipeline(this.pipelines.get(images ? frame.material : 'shadow', pass))
    encoder.setBindGroup(0, this.camera.get({ paintAtlas: atlas, ...this.filters }))
    if (!images) return
    if (this.lampVersion !== lampVersion) {
      device.queue.writeBuffer(this.lamps, 0, lamps)
      this.lampVersion = lampVersion
    }
    encoder.setBindGroup(2, this.surface.get({ ...this.samplers, ...images }))
  }

  dispose() {
    this.camera.clear()
    this.surface.clear()
    this.frame.destroy()
    this.lamps.destroy()
    this.pipelines.clear()
  }
}
