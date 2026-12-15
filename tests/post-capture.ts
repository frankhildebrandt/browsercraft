import { Texture, WebGLRenderTarget, type WebGLRenderer } from 'three'
import { onTestFinished, vi } from 'vitest'
import { FrameView } from '../src/render/post/frame-view'
import { ScreenPainter } from '../src/render/post/screen-pass'

/** Snapshot the bound textures and values at draw time, before the pass swaps targets. */
export function capturePost() {
  const view = new FrameView()
  const input = new Texture()
  const output = new WebGLRenderTarget(480, 270)
  const depth = new Texture()
  view.uniforms.tDepth.value = depth
  view.uniforms.resolution.value.set(output.width, output.height)
  const gl = {} as WebGLRenderer
  const draws: { source: string, values: Record<string, unknown>, output?: Texture, defines: Record<string, unknown> }[] = []
  vi.spyOn(ScreenPainter.prototype, 'draw').mockImplementation((_, material, target) => {
    const values = Object.fromEntries(Object.entries(material.uniforms).map(([key, slot]) => [key, slot.value]))
    draws.push({ source: material.fragmentShader, values, output: target?.texture, defines: { ...material.defines } })
  })
  onTestFinished(() => {
    vi.restoreAllMocks()
    input.dispose()
    output.dispose()
    depth.dispose()
  })
  return { view, input, output, depth, gl, draws }
}
