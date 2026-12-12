import type { WebGLRenderer, WebGLRenderTarget } from 'three'
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js'
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js'
import { ScreenPainter, screenMaterial, textureSlot } from './screen-pass'

export type EdgeFilter = 'fxaa' | 'smaa'

/** Post-process antialiasing on the graded display image. MSAA happens earlier, in the scene target. */
export class EdgeSmoothing {
  private readonly painter = new ScreenPainter()
  private readonly fxaaUniforms = { tDiffuse: textureSlot(), resolution: { value: FXAAShader.uniforms.resolution.value.clone() } }
  private fxaa?: ReturnType<typeof screenMaterial>
  private smaa?: SMAAPass

  setSize(width: number, height: number, useSmaa: boolean) {
    this.fxaaUniforms.resolution.value.set(1 / width, 1 / height)
    this.smaa?.setSize(useSmaa ? width : 1, useSmaa ? height : 1)
  }

  render(gl: WebGLRenderer, filter: EdgeFilter, input: WebGLRenderTarget, output: WebGLRenderTarget) {
    if (filter === 'smaa') {
      if (!this.smaa) {
        this.smaa = new SMAAPass()
        this.smaa.setSize(input.width, input.height)
      }
      this.smaa.render(gl, output, input, 0, false)
      return
    }
    this.fxaa ??= screenMaterial('FXAA', FXAAShader.fragmentShader, this.fxaaUniforms)
    this.fxaaUniforms.tDiffuse.value = input.texture
    this.painter.draw(gl, this.fxaa, output)
  }

  dispose() {
    this.smaa?.dispose()
    this.fxaa?.dispose()
    this.smaa = this.fxaa = undefined
    this.painter.dispose()
  }
}
