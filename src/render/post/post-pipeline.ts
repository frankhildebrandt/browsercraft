import { Color, DepthTexture, HalfFloatType, LinearFilter, WebGLRenderTarget } from 'three'
import type { PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { antialiasingAuto, resolveEffects, usesPostPipeline, type ResolvedEffects } from '../graphics-effects'
import type { GraphicsSettings } from '../graphics-quality'
import { AmbientOcclusion } from './ambient-occlusion'
import { AutoExposure } from './auto-exposure'
import { Bloom } from './bloom'
import { ColorGrade } from './color-grade'
import { DepthOfField } from './depth-of-field'
import { EdgeSmoothing } from './edge-smoothing'
import { FrameHistory } from './frame-history'
import { FrameView, type PostSun } from './frame-view'
import { LightShafts } from './light-shafts'
import { msaaSamples, planStages, type PostStage } from './post-stages'
import { Present } from './present'
import { ScreenPainter, hdrTarget, screenMaterial, textureSlot } from './screen-pass'
import { ScreenShading } from './screen-shading'

/**
 * Copy with NaN and infinity repaired from the valid direct neighbors. Multisampling shades edge samples outside
 * their triangle, where a few shaders (grass among them) produce invalid values; a single such pixel would turn
 * black, and bloom would spread it over the whole frame.
 */
const sanitizeShader = /* glsl */ `
  uniform sampler2D tColor;
  varying vec2 vUv;

  bool invalid(vec4 color) { return any(isnan(color)) || any(isinf(color)); }

  void main() {
    vec4 color = texture2D(tColor, vUv);
    if (!invalid(color)) { gl_FragColor = min(color, vec4(4096.0)); return; }
    vec2 texel = 1.0 / vec2(textureSize(tColor, 0));
    vec4 sum = vec4(0.0);
    float count = 0.0;
    for (int i = 0; i < 4; i++) {
      vec2 offset = vec2(i == 0 ? 1.0 : i == 1 ? -1.0 : 0.0, i == 2 ? 1.0 : i == 3 ? -1.0 : 0.0) * texel;
      vec4 neighbor = texture2D(tColor, vUv + offset);
      if (invalid(neighbor)) continue;
      sum += min(neighbor, vec4(4096.0));
      count += 1.0;
    }
    gl_FragColor = count > 0.0 ? sum / count : vec4(0.0, 0.0, 0.0, 1.0);
  }
`

function displayTarget() {
  return new WebGLRenderTarget(1, 1, { minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false })
}

/**
 * Draws the world into a multisampled HDR target with depth and runs the planned passes onto the canvas. The
 * first-person hand and tool draw into their own layer, which joins before grading: they keep the world depth
 * intact, stay sharp and unshaded by screen-space effects, yet share exposure and look. three.js invalidates a
 * multisampled buffer after resolving it, so nothing draws into the scene target after the world.
 * Inactive settings keep the classic direct canvas path and release every target.
 */
export class PostPipeline {
  private readonly view = new FrameView()
  readonly history = new FrameHistory(this.view)
  private readonly occlusion = new AmbientOcclusion()
  private readonly shading = new ScreenShading(this.view)
  private readonly shafts = new LightShafts(this.view)
  private readonly focus = new DepthOfField(this.view)
  private readonly bloom = new Bloom()
  private readonly exposure = new AutoExposure()
  private readonly grade = new ColorGrade()
  private readonly edges = new EdgeSmoothing()
  private readonly present = new Present()
  private sceneTarget?: WebGLRenderTarget
  private readonly hdr = [hdrTarget(), hdrTarget()] as const
  private readonly display = [displayTarget(), displayTarget()] as const
  private readonly equipment = new WebGLRenderTarget(1, 1, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter })
  private readonly painter = new ScreenPainter()
  private readonly copyUniforms = { tColor: textureSlot() }
  private readonly sanitize = screenMaterial('sanitize', sanitizeShader, this.copyUniforms)
  private readonly clearColor = new Color()
  private equipmentDrawn = false
  private settings?: GraphicsSettings
  private effects?: ResolvedEffects
  private stages: PostStage[] = []
  private reflections = false
  /** Stages the last frame ran, for the performance overlay. */
  ran: PostStage[] = []

  get active() { return this.sceneTarget !== undefined }

  configure(gl: WebGLRenderer, settings: GraphicsSettings, scene: Scene, camera: PerspectiveCamera, width: number, height: number) {
    if (!usesPostPipeline(settings)) {
      this.release()
      return
    }
    this.settings = settings
    this.effects = resolveEffects(settings)
    this.stages = planStages(settings)
    this.reflections = this.effects.screenReflections === 'on'
    const samples = msaaSamples(settings, gl.capabilities.maxSamples)
    if (this.sceneTarget && this.sceneTarget.samples !== samples) this.releaseScene()
    this.sceneTarget ??= new WebGLRenderTarget(width, height, {
      type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, samples,
      depthTexture: new DepthTexture(width, height),
    })
    for (const target of [this.sceneTarget, ...this.hdr, ...this.display, this.equipment]) {
      if (target.width !== width || target.height !== height) target.setSize(width, height)
    }
    this.history.setSize(width, height)
    this.shafts.setSize(width, height)
    this.edges.setSize(width, height)
    this.shading.configure(this.stages.includes('occlusion'), this.effects.contactShadows === 'on')
    this.occlusion.configure(this.effects.ambientOcclusion, scene, camera, this.sceneTarget.depthTexture!, width, height)
    this.bloom.configure(this.effects.bloom, width, height)
  }

  /** Bind the HDR scene target and update the shared camera, depth and sun uniforms. */
  begin(gl: WebGLRenderer, camera: PerspectiveCamera, sun: PostSun) {
    this.history.prepare(this.active && this.reflections, camera)
    const target = this.sceneTarget
    if (!target) return
    this.view.update(camera, target.depthTexture!, target.width, target.height, sun)
    gl.setRenderTarget(target)
  }

  /** Keep the lit world (without the first-person hand) for next frame's reflections. */
  captureHistory(gl: WebGLRenderer, camera: PerspectiveCamera) {
    if (!this.sceneTarget || !this.reflections) return
    this.history.capture(gl, this.sceneTarget.texture, camera)
  }

  /** Bind and clear the transparent equipment layer for the first-person hand and tool. */
  beginEquipment(gl: WebGLRenderer) {
    if (!this.sceneTarget) return
    const alpha = gl.getClearAlpha()
    gl.getClearColor(this.clearColor)
    gl.setRenderTarget(this.equipment)
    gl.setClearColor(0x000000, 0)
    gl.clear()
    gl.setClearColor(this.clearColor, alpha)
    this.equipmentDrawn = true
  }

  /** Run the planned passes and present the graded frame on the canvas. */
  finish(gl: WebGLRenderer, time: number) {
    const { sceneTarget, settings, effects } = this
    this.ran = []
    if (!sceneTarget || !settings || !effects) return
    const autoReset = gl.info.autoReset
    gl.info.autoReset = false
    try {
      this.runPasses(gl, sceneTarget, settings, effects, time)
    } finally {
      gl.info.autoReset = autoReset
      gl.setRenderTarget(null)
      this.equipmentDrawn = false
    }
  }

  private runPasses(gl: WebGLRenderer, sceneTarget: WebGLRenderTarget, settings: GraphicsSettings,
    effects: ResolvedEffects, time: number) {
    let current = sceneTarget
    const advance = () => current = current === this.hdr[0] ? this.hdr[1] : this.hdr[0]
    if (sceneTarget.samples > 0) this.sanitizeInto(gl, sceneTarget, advance())
    const run = (stage: PostStage, pass: () => void) => {
      if (!this.stages.includes(stage)) return
      pass()
      this.ran.push(stage)
    }
    run('occlusion', () => this.occlusion.render(gl, current))
    run('shading', () => {
      const input = current.texture
      this.shading.render(gl, input, this.occlusion.texture, advance())
    })
    if (this.shafts.visible) run('shafts', () => {
      const input = current.texture
      this.shafts.render(gl, input, advance())
    })
    const lens = effects.depthOfField
    if (lens !== 'off') run('focus', () => {
      const input = current.texture
      this.focus.render(gl, lens, input, advance(), time)
    })
    run('bloom', () => this.bloom.render(gl, current))
    run('exposure', () => this.exposure.update(gl, current.texture, time))
    const [graded, smoothed] = this.display
    run('grade', () => this.grade.render(gl, {
      curve: settings.imageLook, exposure: 2 ** settings.exposure,
      adaptation: this.stages.includes('exposure') ? this.exposure.texture : null,
      saturation: settings.saturation, contrast: settings.contrast,
      vignette: effects.vignette === 'on', aberration: effects.chromaticAberration === 'on',
      equipment: this.equipmentDrawn ? this.equipment.texture : null,
    }, current.texture, graded))
    let output = graded
    run('edges', () => {
      this.edges.render(gl, antialiasingAuto(settings) === 'smaa' ? 'smaa' : 'fxaa', graded, smoothed)
      output = smoothed
    })
    run('present', () => this.present.render(gl, output.texture, effects.sharpening, effects.filmGrain === 'on', time))
  }

  /**
   * Copy without invalid pixels. With multisampling it runs first, so in-place passes like bloom never draw into the
   * resolved scene target, which three.js has already invalidated.
   */
  private sanitizeInto(gl: WebGLRenderer, source: WebGLRenderTarget, target: WebGLRenderTarget) {
    this.copyUniforms.tColor.value = source.texture
    this.painter.draw(gl, this.sanitize, target)
  }

  private releaseScene() {
    this.sceneTarget?.depthTexture?.dispose()
    this.sceneTarget?.dispose()
    this.sceneTarget = undefined
    this.occlusion.dispose()
  }

  /** Free every GPU resource while the classic direct path draws. */
  private release() {
    if (!this.sceneTarget) return
    this.releaseScene()
    for (const target of [...this.hdr, ...this.display, this.equipment]) target.setSize(1, 1)
    this.bloom.dispose()
    this.settings = this.effects = undefined
    this.stages = []
    this.reflections = false
  }
}
