import { Color, DepthTexture, HalfFloatType, LinearFilter, WebGLRenderTarget } from 'three'
import type { PerspectiveCamera, Scene, Texture, WebGLRenderer } from 'three'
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
import { HeatHaze } from './heat-haze'
import { IndirectLight } from './indirect-light'
import { LensFlare } from './lens-flare'
import { LensWeather, type LensWeatherState } from './lens-weather'
import { LightShafts } from './light-shafts'
import { MotionBlur } from './motion-blur'
import { msaaSamples, planStages, type PostStage } from './post-stages'
import { Present } from './present'
import { ScreenPainter, hdrTarget, screenMaterial, textureSlot } from './screen-pass'
import { ScreenShading } from './screen-shading'
import { TemporalAntialiasing } from './temporal-aa'
import { VolumetricLight, type SunShadow } from './volumetric-light'

/** What the post passes need to know about the frame beyond the camera and the depth buffer. */
export interface PostFrame {
  sun: PostSun
  /** The sun shadow map for volumetric light, or null while shadows are off. */
  shadow: SunShadow | null
  /** Fog and weather haze from 0 to 1; it thickens the volumetric light. */
  mist: number
  wetness: number
  lens: LensWeatherState
  time: number
}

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
  private readonly indirect = new IndirectLight(this.view)
  private readonly volumetric = new VolumetricLight(this.view)
  private readonly temporal = new TemporalAntialiasing(this.view)
  private readonly heat = new HeatHaze(this.view)
  private readonly motion = new MotionBlur(this.view)
  private readonly flare = new LensFlare(this.view)
  private readonly lensWeather = new LensWeather()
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
  private frame?: PostFrame
  private jittered = false
  /** Stages the last frame ran, for the performance overlay. */
  ran: PostStage[] = []

  get active() { return this.sceneTarget !== undefined }

  /** The HDR target the world is drawn into while the pipeline is active, or null for the canvas. */
  get worldTarget() { return this.sceneTarget ?? null }

  /** `density` is the number of buffer pixels per CSS pixel and axis: 2 on a Retina screen or when supersampling. */
  configure(gl: WebGLRenderer, settings: GraphicsSettings, scene: Scene, camera: PerspectiveCamera, width: number, height: number,
    density = 1) {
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
    this.resizePasses(width, height)
    this.view.reset()
    this.view.temporal = this.stages.includes('temporal')
    this.shading.configure(this.stages.includes('occlusion'), this.effects.contactShadows === 'on')
    this.occlusion.configure(this.effects.ambientOcclusion, scene, camera, this.sceneTarget.depthTexture!, width, height, density)
    this.focus.configure(density)
    this.bloom.configure(this.effects.bloom, width, height)
  }

  /** Shrinking an unused target releases its GPU allocation even when the canvas size itself did not change. */
  private resizePasses(width: number, height: number) {
    const resize = (pass: { setSize(width: number, height: number): void }, active: boolean) =>
      pass.setSize(active ? width : 1, active ? height : 1)
    resize(this.history, this.reflections)
    resize(this.shafts, this.stages.includes('shafts'))
    resize(this.indirect, this.stages.includes('indirect'))
    resize(this.volumetric, this.stages.includes('volumetric'))
    resize(this.temporal, this.stages.includes('temporal'))
    resize(this.flare, this.stages.includes('flare'))
    this.edges.setSize(width, height, !!this.settings && antialiasingAuto(this.settings) === 'smaa')
  }

  /**
   * Bind the HDR scene target, update the shared camera, depth and sun uniforms and, for temporal antialiasing,
   * jitter the projection until `endWorld`.
   */
  begin(gl: WebGLRenderer, camera: PerspectiveCamera, frame: PostFrame) {
    this.history.prepare(this.active && this.reflections, camera)
    const target = this.sceneTarget
    if (!target) return
    this.frame = frame
    this.view.update(camera, target.depthTexture!, target.width, target.height, frame.sun, frame.time)
    this.jittered = this.view.temporal
    if (this.jittered) this.temporal.jitter(camera, target.width, target.height)
    gl.setRenderTarget(target)
  }

  /**
   * Remove the jitter and keep the lit world (without the first-person hand) for next frame's reflections. The copy
   * keeps the frame's draw statistics, which would otherwise only count the copy.
   */
  endWorld(gl: WebGLRenderer, camera: PerspectiveCamera) {
    if (this.jittered) camera.updateProjectionMatrix()
    this.jittered = false
    if (!this.sceneTarget || !this.reflections) return
    const autoReset = gl.info.autoReset
    gl.info.autoReset = false
    try {
      this.history.capture(gl, this.sceneTarget.texture, camera)
    } finally {
      gl.info.autoReset = autoReset
    }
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
  finish(gl: WebGLRenderer) {
    const { sceneTarget, settings, effects, frame } = this
    this.ran = []
    if (!sceneTarget || !settings || !effects || !frame) return
    const autoReset = gl.info.autoReset
    gl.info.autoReset = false
    try {
      this.runPasses(gl, sceneTarget, settings, effects, frame)
    } finally {
      gl.info.autoReset = autoReset
      gl.setRenderTarget(null)
      this.equipmentDrawn = false
    }
  }

  private runPasses(gl: WebGLRenderer, sceneTarget: WebGLRenderTarget, settings: GraphicsSettings,
    effects: ResolvedEffects, frame: PostFrame) {
    const { time } = frame
    let current = sceneTarget
    const advance = () => current = current === this.hdr[0] ? this.hdr[1] : this.hdr[0]
    const writable = () => current === sceneTarget ? sceneTarget.samples === 0 : this.hdr.includes(current)
    if (sceneTarget.samples > 0) this.sanitizeInto(gl, sceneTarget, advance())
    const run = (stage: PostStage, pass: () => void) => {
      if (!this.stages.includes(stage)) return
      pass()
      this.ran.push(stage)
    }
    /** Run a pass that reads the current HDR image and writes the next one. */
    const chain = (stage: PostStage, pass: (input: Texture, output: WebGLRenderTarget) => void) =>
      run(stage, () => {
        const input = current.texture
        pass(input, advance())
      })
    run('occlusion', () => this.occlusion.render(gl, current))
    chain('shading', (input, output) => this.shading.render(gl, input, this.occlusion.texture, output))
    const bounce = effects.indirectLight
    if (bounce !== 'off') chain('indirect', (input, output) => this.indirect.render(gl, bounce, input, output))
    const haze = effects.volumetricLight
    if (haze !== 'off' && this.volumetric.visible) chain('volumetric', (input, output) =>
      this.volumetric.render(gl, haze, frame.shadow, frame.sun.direction, frame.mist, input, output))
    if (this.shafts.visible) chain('shafts', (input, output) => this.shafts.render(gl, input, output))
    // MSAA already repaired the image above. Repeat only if a lighting pass has run since then.
    if (sceneTarget.samples === 0 || this.ran.length > 0) this.sanitizeInto(gl, current, advance())
    run('temporal', () => current = this.temporal.render(gl, current.texture))
    chain('heat', (input, output) => this.heat.render(gl, input, output, time))
    const shutter = effects.motionBlur
    if (shutter !== 'off') chain('motion', (input, output) => this.motion.render(gl, shutter, input, output))
    const lens = effects.depthOfField
    if (lens !== 'off') chain('focus', (input, output) => this.focus.render(gl, lens, input, output, time))
    run('bloom', () => {
      if (!writable()) this.sanitizeInto(gl, current, advance())
      this.bloom.render(gl, current)
    })
    chain('flare', (input, output) => this.flare.render(gl, input, output))
    run('exposure', () => this.exposure.update(gl, current.texture, time))
    let display = this.display[0]
    const nextDisplay = () => display = display === this.display[0] ? this.display[1] : this.display[0]
    run('grade', () => this.grade.render(gl, {
      curve: settings.imageLook, exposure: 2 ** settings.exposure,
      adaptation: this.stages.includes('exposure') ? this.exposure.texture : null,
      saturation: settings.saturation, contrast: settings.contrast, whiteBalance: settings.whiteBalance,
      vignette: effects.vignette === 'on', aberration: effects.chromaticAberration === 'on',
      nightVision: effects.nightVision === 'on', look: effects.filmLook,
      equipment: this.equipmentDrawn ? this.equipment.texture : null,
    }, current.texture, display))
    if (LensWeather.active(frame.lens)) run('lens', () => {
      const input = display.texture
      this.lensWeather.render(gl, frame.lens, input, nextDisplay(), time)
    })
    run('edges', () => {
      const input = display
      this.edges.render(gl, antialiasingAuto(settings) === 'smaa' ? 'smaa' : 'fxaa', input, nextDisplay())
    })
    run('present', () => this.present.render(gl, display.texture, effects.sharpening, effects.filmGrain === 'on', time))
  }

  /**
   * Copy without invalid pixels. It runs after the screen-space lighting, before temporal antialiasing, blur, bloom,
   * flare and eye adaptation, which would spread one invalid pixel over the whole frame for a frame or for good.
   * With multisampling it also runs first, so in-place passes never draw into the resolved scene target, which
   * three.js has already invalidated, and lighting passes do not gather invalid edge samples.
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
  release() {
    if (!this.sceneTarget) return
    this.releaseScene()
    for (const target of [...this.hdr, ...this.display, this.equipment]) target.setSize(1, 1)
    this.bloom.dispose()
    this.settings = this.effects = undefined
    this.stages = []
    this.reflections = false
    this.resizePasses(1, 1)
  }
}
