import { Vector2 } from 'three'
import type { WebGLRenderer, WebGLRenderTarget } from 'three'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'

export type BloomLevel = 'off' | 'subtle' | 'strong'

/**
 * Strength, spread and HDR threshold. Only the sun, flames, lava and glowing blocks exceed the threshold; surfaces
 * lit brightly by a lamp stay below it, so they do not glow like a light source of their own.
 */
const levels = {
  subtle: { strength: .2, radius: .5, threshold: 1.8 },
  strong: { strength: .38, radius: .65, threshold: 1.5 },
} as const

/** HDR bloom composited back into the frame before tone mapping. */
export class Bloom {
  private pass?: UnrealBloomPass

  configure(level: BloomLevel, width: number, height: number) {
    if (level === 'off') {
      this.dispose()
      return
    }
    this.pass ??= new UnrealBloomPass(new Vector2(width, height), 1, 0, 0)
    Object.assign(this.pass, levels[level])
    if (this.pass.resolution.x !== width || this.pass.resolution.y !== height) {
      this.pass.resolution.set(width, height)
      this.pass.setSize(width, height)
    }
  }

  /** Add the glow onto `target` in place. */
  render(gl: WebGLRenderer, target: WebGLRenderTarget) {
    this.pass?.render(gl, target, target, 0, false)
  }

  dispose() {
    this.pass?.dispose()
    this.pass = undefined
  }
}
