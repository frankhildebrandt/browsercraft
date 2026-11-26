import type { Material, WebGLProgramParametersWithUniforms } from 'three'

/** Replace each line in a shader chunk and fail loudly when three.js no longer contains it. */
export function patchChunk(chunk: string, replacements: readonly (readonly [string, string])[]) {
  return replacements.reduce((source, [line, replacement]) => {
    if (!source.includes(line)) throw new Error(`Shaderzeile fehlt: ${line}`)
    return source.replace(line, replacement)
  }, chunk)
}

/** A shader patch that can be switched at runtime; switching recompiles every material it was applied to. */
export abstract class ShaderFeature<M extends Material = Material> {
  protected readonly materials = new Set<M>()
  private on = false

  constructor(private readonly name: string) {}

  get enabled() { return this.on }

  set(enabled: boolean) {
    if (enabled === this.on) return
    this.on = enabled
    for (const material of this.materials) material.needsUpdate = true
  }

  /** Chain the patch after the material's existing patches; it compiles in only while the feature is on. */
  apply(material: M) {
    const previous = material.onBeforeCompile
    const key = material.customProgramCacheKey.bind(material)
    material.customProgramCacheKey = () => `${key()}|${this.name}-${this.on}`
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer)
      if (this.on) this.patch(shader)
    }
    this.materials.add(material)
  }

  protected abstract patch(shader: WebGLProgramParametersWithUniforms): void
}
