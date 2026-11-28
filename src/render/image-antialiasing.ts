import { FramebufferTexture, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, ShaderMaterial, Vector2 } from 'three'
import type { WebGLRenderer } from 'three'
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js'

/** Smooth contrast edges in the displayed colors, after the world and first-person equipment. */
export class ImageAntialiasing {
  private readonly uniforms = {
    tDiffuse: { value: null as FramebufferTexture | null },
    resolution: { value: new Vector2(1, 1) },
  }
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2)
  readonly quad = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    name: 'Browsercraft FXAA',
    uniforms: this.uniforms,
    vertexShader: FXAAShader.vertexShader,
    fragmentShader: FXAAShader.fragmentShader,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  }))

  constructor() { this.camera.position.z = 1 }

  get active() { return this.uniforms.tDiffuse.value !== null }

  resize(enabled: boolean, width: number, height: number) {
    const { tDiffuse, resolution } = this.uniforms
    const frame = tDiffuse.value
    if (enabled && frame?.image.width === width && frame.image.height === height) return
    frame?.dispose()
    tDiffuse.value = null
    if (!enabled || width < 1 || height < 1) return
    const texture = this.frameTexture(width, height)
    texture.minFilter = texture.magFilter = LinearFilter
    tDiffuse.value = texture
    resolution.value.set(1 / width, 1 / height)
  }

  apply(gl: WebGLRenderer) {
    const frame = this.uniforms.tDiffuse.value
    if (!frame) return
    gl.copyFramebufferToTexture(frame)
    const { autoReset } = gl.info
    gl.info.autoReset = false
    try {
      gl.render(this.quad, this.camera)
    } finally {
      gl.info.autoReset = autoReset
    }
  }

  /** Match the opaque swapchain, which cannot be copied into RGBA textures on WebKit. */
  private frameTexture(width: number, height: number) {
    const texture = new FramebufferTexture(width, height)
    texture.internalFormat = 'RGB8'
    return texture
  }
}
