import {
  Color, DepthTexture, HalfFloatType, LinearSRGBColorSpace, Matrix4, RenderTarget, Vector2, Vector3, WebGPUCoordinateSystem,
} from 'three/webgpu'
import type { Node, PerspectiveCamera, Scene, WebGPURenderer } from 'three/webgpu'
import { float, sampler, texture, uniform, uv, vec3, vec4 } from 'three/tsl'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { fxaa } from 'three/addons/tsl/display/FXAANode.js'
import { smaa } from 'three/addons/tsl/display/SMAANode.js'
import { FullscreenPasses } from 'slop3.js/three/fullscreen-passes'
import { CameraHistory, jitterProjection } from 'slop3.js/three/temporal-camera'
import { antialiasingAuto, resolveEffects, usesPostPipeline } from '../graphics-effects'
import { activeShader, type GraphicsSettings } from '../graphics-quality'
import type { PostFrame } from '../post/post-pipeline'
import { msaaSamples, planStages, type PostStage } from '../post/post-stages'
import { curves, grade, present } from './post/grading'
import { optics, wetLens } from './post/lens'
import { combineLight, localLight, sunLens } from './post/light'
import { adapt, temporal } from './post/temporal'
import { ScreenLight } from './screen-light'

/** The direct path has no extra target, no fullscreen shader and no history. */
export class WebGpuPost {
  private chain?: PostChain
  private settings?: GraphicsSettings
  private width = 1
  private height = 1
  private key = ''
  ran: PostStage[] = []
  antialiasing = false

  configure(renderer: WebGPURenderer, settings: GraphicsSettings, width: number, height: number) {
    const aa = antialiasingAuto(settings)
    renderer.toneMapping = curves[settings.imageLook]
    renderer.toneMappingExposure = 2 ** settings.exposure
    const key = JSON.stringify([settings, width, height])
    if (key === this.key) return
    this.dispose()
    this.key = key
    this.antialiasing = aa !== 'off'
    this.width = width
    this.height = height
    if (usesPostPipeline(settings) || aa === 'fxaa') this.settings = settings
  }

  render(renderer: WebGPURenderer, scene: Scene, camera: PerspectiveCamera, frame: PostFrame, equipment?: () => void) {
    if (!this.settings) {
      renderer.render(scene, camera)
      equipment?.()
      return 0
    }
    if (!this.chain || this.chain.hasEquipment !== Boolean(equipment)) {
      this.chain?.dispose()
      this.chain = new PostChain(this.settings, this.width, this.height, Boolean(equipment))
      this.ran = this.chain.stages
    }
    return this.chain.render(renderer, scene, camera, frame, equipment)
  }

  dispose() {
    this.chain?.dispose()
    this.chain = this.settings = undefined
    this.ran = []
    this.key = ''
    this.antialiasing = false
  }
}

class PostChain {
  private readonly world: RenderTarget
  private readonly hand?: RenderTarget
  private readonly clear = new Color() as ReturnType<WebGPURenderer['getClearColor']>
  private readonly passes: FullscreenPasses
  private readonly resources: { dispose(): void }[] = []
  private readonly screen?: ScreenLight
  private readonly weather = uniform(new Vector3())
  private readonly clock = uniform(0)
  private readonly elapsed = uniform(0)
  private readonly shutter = uniform(0)
  private readonly range = uniform(new Vector2())
  private readonly sun = uniform(new Vector3())
  private readonly sunlight = uniform(0)
  private readonly radiance = uniform(new Vector3())
  private readonly sunUv = uniform(new Vector2())
  private readonly projection = uniform(new Matrix4())
  private readonly inverse = uniform(new Matrix4())
  private readonly history = new CameraHistory()
  private readonly reprojection = uniform(new Matrix4())
  private readonly valid = uniform(0)
  private readonly shutterSpeed: number
  private index = 0
  readonly stages: PostStage[]

  constructor(settings: GraphicsSettings, width: number, height: number, readonly hasEquipment: boolean) {
    const aa = antialiasingAuto(settings)
    const fx = resolveEffects(settings)
    if (activeShader(settings) !== 'pbr') fx.screenReflections = 'off'
    this.stages = planStages(settings)
    this.shutterSpeed = fx.motionBlur === 'cinematic' ? .5 : .25
    const samples = msaaSamples(settings, 4)
    const z = new DepthTexture(width, height)
    const hdr = { type: HalfFloatType, colorSpace: LinearSRGBColorSpace } as const
    this.world = new RenderTarget(width, height, { ...hdr, depthTexture: z, samples })
    this.resources.push(this.world, z)
    if (hasEquipment) {
      this.hand = new RenderTarget(width, height, hdr)
      this.resources.push(this.hand)
    }
    const passes = new FullscreenPasses(width, height)
    this.passes = passes
    this.resources.push(passes)
    const raw = texture(this.world.texture)
    const needsDepth = this.stages.some(stage => ['shading', 'indirect', 'volumetric', 'shafts', 'heat', 'motion',
      'focus', 'flare', 'temporal'].includes(stage)) || fx.screenReflections === 'on'
    const depth = samples && needsDepth ? passes.resolveDepth(z) : texture(z)
    const original = raw.rgb
    let lit = original
    if (this.stages.includes('shading') || this.stages.includes('indirect')) {
      const light = passes.buffer(Math.ceil(width / 2), Math.ceil(height / 2))
      passes.pass(localLight(fx)(raw, depth, uv(), this.inverse, this.projection, this.sun, this.sunlight), light)
      lit = vec3(combineLight(raw, texture(light.texture), depth, uv(), this.range))
    }
    if (fx.screenReflections !== 'off' || fx.volumetricLight !== 'off') {
      this.screen = new ScreenLight(fx)
      this.resources.push(this.screen)
      lit = this.screen.apply(raw, depth, lit)
    }
    if (fx.lightShafts === 'on' || fx.lensFlare === 'on') {
      lit = lit.add(vec3(sunLens(fx)(raw, depth, uv(), this.sunUv, this.radiance)))
    }
    let image = lit === original ? raw : passes.write(lit)
    if (aa === 'taa') {
      const history = passes.buffer()
      image = passes.write(temporal(image, texture(history.texture), sampler(image), uv(), depth.r, this.reprojection, this.valid))
      passes.pass(image, history)
    }
    if (fx.motionBlur !== 'off' || fx.depthOfField !== 'off' || fx.heatHaze !== 'off') {
      image = passes.write(optics(fx)(image, sampler(image), depth, uv(), this.range, this.reprojection, this.shutter, this.clock))
    }
    if (fx.bloom !== 'off') {
      const glow = fx.bloom === 'strong' ? bloom(image, .38, .65, 1.5) : bloom(image, .2, .5, 1.8)
      this.resources.push(glow)
      image = passes.write(image.rgb.add(glow.rgb))
    }
    let exposure: Node<'float'> = float(1)
    if (fx.autoExposure === 'on') {
      const history = passes.buffer(1, 1)
      const value = passes.write(vec3(adapt(image, texture(history.texture).r, this.elapsed, this.valid)), passes.buffer(1, 1))
      passes.pass(value, history)
      exposure = value.r
    }
    const hand = this.hand && texture(this.hand.texture)
    image = passes.write(grade(image, hand, settings, fx, width / height, exposure))
    if (fx.lensWeather === 'on') image = passes.write(wetLens(image, width / height, this.clock, this.weather))
    if (aa === 'fxaa' || aa === 'smaa') {
      const edges = aa === 'smaa' ? smaa(image) : fxaa(image)
      this.resources.push(edges)
      image = passes.write(vec4(edges).rgb)
    }
    passes.pass(vec4(present(image, fx, this.clock, width, height), 1))
  }

  private update(camera: PerspectiveCamera, frame: PostFrame) {
    const dt = frame.time - this.clock.value
    const previous = this.history.update(camera, this.reprojection.value)
    this.valid.value = previous && dt >= 0 && dt < .5 ? 1 : 0
    this.elapsed.value = Math.max(0, Math.min(dt, .5))
    this.clock.value = frame.time
    this.shutter.value = dt > 0 && this.valid.value ? this.shutterSpeed * Math.min(2, 1 / (60 * dt)) : 0
    this.weather.value.set(frame.lens.rain, frame.lens.frost, frame.lens.underwater)
    this.range.value.set(camera.near, camera.far)
    this.projection.value.copy(camera.projectionMatrix)
    this.inverse.value.copy(camera.projectionMatrixInverse)
    const sun = this.sun.value.copy(frame.sun.direction).transformDirection(camera.matrixWorldInverse)
    this.sunlight.value = frame.sun.strength
    const { r, g, b } = frame.sun.color
    this.radiance.value.set(r, g, b).multiplyScalar(sun.z < -.05 ? frame.sun.strength : 0)
    const proj = camera.projectionMatrix.elements
    this.sunUv.value.set(.5 + sun.x * proj[0] * .5 / Math.max(.05, -sun.z), .5 - sun.y * proj[5] * .5 / Math.max(.05, -sun.z))
    this.screen?.update(camera, frame)
    this.index++
  }

  render(renderer: WebGPURenderer, scene: Scene, camera: PerspectiveCamera, frame: PostFrame, equipment?: () => void) {
    const previous = renderer.getRenderTarget()
    const face = renderer.getActiveCubeFace()
    const mip = renderer.getActiveMipmapLevel()
    camera.coordinateSystem = WebGPUCoordinateSystem
    camera.updateProjectionMatrix()
    if (this.stages.includes('temporal')) jitterProjection(camera, this.world.width, this.world.height, this.index)
    try {
      renderer.setRenderTarget(this.world)
      renderer.render(scene, camera)
      this.update(camera, frame)
      if (equipment && this.hand) {
        const alpha = renderer.getClearAlpha()
        renderer.getClearColor(this.clear)
        renderer.setRenderTarget(this.hand)
        try {
          renderer.setClearColor(0, 0)
          renderer.clear()
        } finally {
          renderer.setClearColor(this.clear, alpha)
        }
        equipment()
      }
      const start = performance.now()
      this.passes.render(renderer)
      return performance.now() - start
    } finally {
      if (this.stages.includes('temporal')) camera.updateProjectionMatrix()
      renderer.setRenderTarget(previous, face, mip)
    }
  }

  dispose() {
    for (const resource of this.resources) resource.dispose()
  }
}
