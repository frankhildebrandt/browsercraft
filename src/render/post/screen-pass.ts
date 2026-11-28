import { HalfFloatType, LinearFilter, ShaderMaterial, WebGLRenderTarget } from 'three'
import type { IUniform, Texture, WebGLRenderer } from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

/**
 * Interleaved gradient noise per pixel, for jittering ray starts and sample rotations. `noiseFrame` shifts the
 * pattern every frame so temporal antialiasing averages the noise away; without it the pattern stays still.
 */
export const screenNoiseShader = /* glsl */ `
  uniform float noiseFrame;
  float screenNoise(vec2 pixel) {
    pixel += noiseFrame * vec2(5.588238, 2.313549);
    return fract(52.9829189 * fract(dot(pixel, vec2(0.06711056, 0.00583715))));
  }
`

/** Create a material that shades every pixel of a full-screen triangle. */
export function screenMaterial(name: string, fragmentShader: string, uniforms: Record<string, IUniform>,
  options: Partial<Pick<ShaderMaterial, 'blending' | 'transparent' | 'defines'>> = {}) {
  return new ShaderMaterial({
    name: `Browsercraft ${name}`, uniforms, vertexShader, fragmentShader,
    depthTest: false, depthWrite: false, toneMapped: false, ...options,
  })
}

/** Create a linear HDR color target for intermediate passes. */
export function hdrTarget(width = 1, height = 1) {
  return new WebGLRenderTarget(width, height, {
    type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false,
  })
}

/** Draws full-screen materials into a target, or onto the canvas for `null`. */
export class ScreenPainter {
  private readonly quad = new FullScreenQuad()

  draw(gl: WebGLRenderer, material: ShaderMaterial, target: WebGLRenderTarget | null, clear = true) {
    const autoClear = gl.autoClear
    this.quad.material = material
    gl.setRenderTarget(target)
    gl.autoClear = clear
    try {
      this.quad.render(gl)
    } finally {
      gl.autoClear = autoClear
    }
  }

  dispose() { this.quad.dispose() }
}

/** A uniform slot for a texture that changes per frame. */
export const textureSlot = () => ({ value: null as Texture | null })
