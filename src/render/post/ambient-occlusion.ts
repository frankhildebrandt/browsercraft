import { WebGLRenderTarget } from 'three'
import type { DepthTexture, PerspectiveCamera, Scene, Texture, WebGLRenderer } from 'three'
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js'

export type OcclusionLevel = 'off' | 'medium' | 'high' | 'ultra'

/** Sample counts, buffer scale and world radius per level. Medium traces at half resolution. */
const levels = {
  medium: { samples: 8, scale: .5, radius: .62 },
  high: { samples: 16, scale: 1, radius: .62 },
  ultra: { samples: 32, scale: 1, radius: .9 },
} as const

/**
 * Buffer scale for a level: with `density` buffer pixels per CSS pixel and axis (supersampling or a Retina screen),
 * trace no finer than one sample per CSS pixel. Soft occlusion shows no more detail than that.
 */
export function occlusionScale(level: Exclude<OcclusionLevel, 'off'>, density: number) {
  return Math.max(.25, levels[level].scale / Math.max(1, density))
}

/** GTAO that reconstructs normals from the main depth buffer, so it needs no second scene pass. */
class DepthOnlyGtao extends GTAOPass {
  /** Allocated by the base class only for its own normal pass. */
  declare normalRenderTarget: WebGLRenderTarget | undefined

  /**
   * Give the base class an empty normal target: it reads its depth texture, resizes and disposes it even when
   * the depth buffer comes from outside. The target is never drawn into, so it holds no GPU memory.
   */
  override setGBuffer(depthTexture?: DepthTexture, normalTexture?: Texture) {
    this.normalRenderTarget ??= new WebGLRenderTarget(1, 1)
    super.setGBuffer(depthTexture, normalTexture)
  }
}

/** Ground-truth ambient occlusion in voxel scale: corners, overhangs and the feet of walls darken. */
export class AmbientOcclusion {
  private pass?: DepthOnlyGtao
  private depth?: DepthTexture
  private level: OcclusionLevel = 'off'

  /** The denoised occlusion of the last frame, or null while the effect is off. */
  get texture(): Texture | null { return this.pass?.gtaoMap ?? null }

  configure(level: OcclusionLevel, scene: Scene, camera: PerspectiveCamera, depth: DepthTexture, width: number, height: number,
    density = 1) {
    if (level === 'off' || this.level !== level || this.depth !== depth) this.dispose()
    this.level = level
    if (level === 'off') return
    const { samples, radius } = levels[level]
    const scale = occlusionScale(level, density)
    const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale))
    if (!this.pass) {
      this.depth = depth
      this.pass = new DepthOnlyGtao(scene, camera, w, h, { depthTexture: depth })
      this.pass.updateGtaoMaterial({ radius, distanceExponent: 1.6, thickness: 1.4, scale: 1, samples })
      this.pass.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 })
      this.pass.output = GTAOPass.OUTPUT.Off
    }
    if (this.pass.width !== w || this.pass.height !== h) this.pass.setSize(w, h)
  }

  /** Trace and denoise the occlusion; the shading pass applies it to the color. */
  render(gl: WebGLRenderer, input: WebGLRenderTarget) {
    this.pass?.render(gl, input, input, 0, false)
  }

  dispose() {
    this.pass?.dispose()
    this.pass = undefined
    this.depth = undefined
  }
}
