import type { Draw, Submission } from 'slop3.js/three/static-draws'

type Context = Draw['context']
type DrawRange = NonNullable<ReturnType<Draw['getDrawParameters']>>

/** Private Three r183 state, confined to the benchmark's WebGPU backend. */
interface Backend {
  draw: ReturnType<Submission>
  finishRender(context: Context): void
  beginBundle(context: Context): void
  finishBundle(context: Context, holder: object): void
  pipelineUtils: { _activePipelines: WeakMap<GPURenderPassEncoder, GPURenderPipeline> }
  get(key: object): {
    currentPass: GPURenderPassEncoder
    currentSets: object
    pipeline: GPURenderPipeline
    buffer: GPUBuffer
    group: GPUBindGroup
    bundleGPU: GPURenderBundle
  }
}

/** Three can replace native bindings in place. Its draw parameter object is mutable too. */
class Recording {
  private readonly pipeline
  private readonly groups
  private readonly vertices
  private readonly index
  private readonly range

  constructor(backend: Backend, draw: Draw, range: DrawRange, readonly bundle: GPURenderBundle) {
    this.pipeline = backend.get(draw.pipeline).pipeline
    this.groups = draw.getBindings().map(group => backend.get(group).group)
    this.vertices = draw.getVertexBuffers().map(attribute => backend.get(attribute).buffer)
    const index = draw.getIndex()
    this.index = index && backend.get(index).buffer
    this.range = { ...range }
  }

  matches(backend: Backend, draw: Draw, range: DrawRange) {
    if (this.pipeline !== backend.get(draw.pipeline).pipeline || this.range.vertexCount !== range.vertexCount ||
      this.range.firstVertex !== range.firstVertex || this.range.instanceCount !== range.instanceCount) return false
    const groups = draw.getBindings(), vertices = draw.getVertexBuffers(), index = draw.getIndex()
    if (this.index !== (index && backend.get(index).buffer) ||
      this.groups.length !== groups.length || this.vertices.length !== vertices.length) return false
    for (let i = 0; i < groups.length; i++) if (this.groups[i] !== backend.get(groups[i]).group) return false
    for (let i = 0; i < vertices.length; i++) if (this.vertices[i] !== backend.get(vertices[i]).buffer) return false
    return true
  }
}

/** Replay each visible section in its original position, batching only consecutive eligible draws. */
export class RenderBundles {
  readonly stats = { draws: 0, recorded: 0, calls: 0 }
  private readonly cache = new WeakMap<Draw, Recording>()
  private readonly pending: GPURenderBundle[] = []
  private context?: Context

  /** Discard warm-up counters without discarding the actual recordings. */
  reset() {
    this.stats.draws = this.stats.recorded = this.stats.calls = 0
  }

  /** executeBundles clears all of the pass's bindings. Invalidate both of Three's matching caches. */
  private flush(backend: Backend) {
    if (!this.pending.length || !this.context) return
    const data = backend.get(this.context)
    data.currentPass.executeBundles(this.pending)
    this.pending.length = 0
    this.stats.calls++
    backend.pipelineUtils._activePipelines.delete(data.currentPass)
    data.currentSets = { attributes: {}, bindingGroups: [], pipeline: null, index: null }
  }

  readonly submit: Submission = source => {
    const backend = source as Backend
    const direct = backend.draw.bind(backend)
    const finish = backend.finishRender.bind(backend)
    backend.draw = (draw, info) => {
      this.flush(backend)
      direct(draw, info)
    }
    backend.finishRender = pass => {
      this.flush(backend)
      finish(pass)
    }

    return (draw, info) => {
      const range = draw.getDrawParameters()
      if (!range || draw.material.transparent || draw.material.stencilWrite || draw.context.occlusionQueryCount ||
        'isArrayCamera' in draw.camera || 'isBatchedMesh' in draw.object || draw.getIndirect()) return backend.draw(draw, info)
      if (this.context !== draw.context) {
        this.flush(backend)
        this.context = draw.context
      }
      let recording = this.cache.get(draw)
      if (recording?.matches(backend, draw, range)) {
        info.update(draw.object, range.vertexCount, range.instanceCount)
      } else {
        const holder = {}
        backend.beginBundle(draw.context)
        try {
          direct(draw, info)
        } finally {
          backend.finishBundle(draw.context, holder)
        }
        recording = new Recording(backend, draw, range, backend.get(holder).bundleGPU)
        this.cache.set(draw, recording)
        this.stats.recorded++
      }
      this.stats.draws++
      this.pending.push(recording.bundle)
    }
  }
}
