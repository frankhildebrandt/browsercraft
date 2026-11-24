import type { Camera, Object3D, Scene, Texture, WebGLRenderer } from 'three'

const COMPLETION_STATUS_KHR = 0x91b1
const MAX_LINK_WAIT_MS = 1000

type StartupStep = { label: string } & ({ texture: Texture } | { object: Object3D })
type Program = NonNullable<WebGLRenderer['info']['programs']>[number]

/** Upload one atlas or start linking one material per frame while the loading UI can still paint. */
export class RenderStartup {
  private readonly uploaded = new Set<Texture>()
  private readonly modes = new Map<string, { next: number; ready: boolean; waitSince?: number }>()
  private readonly linking = new Set<Program>()
  stage?: string

  constructor(private readonly renderer: WebGLRenderer, private readonly scene: Scene, private readonly camera: Camera) {}

  reset() {
    this.uploaded.clear()
    this.modes.clear()
    this.linking.clear()
  }

  ready(mode: string) {
    this.stage = undefined
    return this.modes.get(mode)?.ready === true
  }

  advance(mode: string, steps: readonly StartupStep[]) {
    this.stage = undefined
    const state = this.modes.get(mode) ?? { next: 0, ready: false }
    if (state.ready) return true
    this.modes.set(mode, state)
    while (state.next < steps.length) {
      const step = steps[state.next++]
      if ('texture' in step) {
        if (this.uploaded.has(step.texture)) continue
        this.renderer.initTexture(step.texture)
        this.uploaded.add(step.texture)
      } else {
        const before = this.renderer.info.programs?.length ?? 0
        this.renderer.compile(step.object, this.camera, this.scene)
        if (this.renderer.extensions.has('KHR_parallel_shader_compile')) {
          for (const program of this.renderer.info.programs?.slice(before) ?? []) this.linking.add(program)
        }
      }
      this.stage = step.label
      return false
    }
    const context = this.renderer.getContext()
    for (const program of this.linking) {
      if (!program.program || context.getProgramParameter(program.program as WebGLProgram, COMPLETION_STATUS_KHR)) {
        this.linking.delete(program)
      }
    }
    state.waitSince ??= performance.now()
    if (this.linking.size && performance.now() - state.waitSince < MAX_LINK_WAIT_MS) {
      this.stage = 'Shader-Link'
      return false
    }
    state.ready = true
    return true
  }
}
