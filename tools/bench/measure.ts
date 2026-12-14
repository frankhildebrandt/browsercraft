import { advanceDaylight } from '../../src/world/night-sky'
import { DEFAULT_TERRAIN_BATCHING, type WebGpuOptions } from '../../src/render/webgpu/options'
import type { BuiltScene, SceneView } from '../scenes/scene'
import { DEFAULT_TIME, SceneStage } from '../scenes/stage'
import { checkTerrain } from '../scenes/terrain'
import { parseProfile } from './profile-spec'
import { RenderBundles } from './render-bundles'
import { routeFrames } from './route'
import type { RouteFrame } from './route'
import { PhaseTotals, summarize } from './stats'

export interface BenchOptions {
  width: number
  height: number
  frames: number
  batch: number
  webgpu: boolean
  bundles?: boolean
  nativeTerrain?: boolean
  batchTerrain?: WebGpuOptions['batchTerrain']
  /** Profile specs such as `cinema` or `cinema+bloom=off`; see `parseProfile`. */
  profiles: readonly string[]
}

/** Simulated display rate: shadow and mirror cadences see the clock of a 60 Hz game. */
const FRAME_SECONDS = 1 / 60
/** The game refreshes light sources every 120 ms, about every seventh frame at 60 Hz. */
const LIGHT_REFRESH_FRAMES = 7
const MAX_WARMUP_FRAMES = 900
/** Frames spent at the start after the warm-up flight, so the jump back costs nothing in the measurement. */
const SETTLE_FRAMES = 30

/**
 * Advance the weather clock and the time of day by one 60 Hz frame per draw, as the game does, so the sun
 * keeps moving and time-based cadences never see time run backwards.
 */
class FrameClock {
  private frames = 0

  constructor(private readonly stage: SceneStage) {}

  next(view: SceneView) {
    const seconds = this.frames++ * FRAME_SECONDS
    return { view: { ...view, time: advanceDaylight(view.time ?? DEFAULT_TIME, seconds) }, clock: this.stage.clock(view, 0) + seconds }
  }
}

/**
 * Fly the prepared route once to compile shaders, draining the queue periodically to bound pending work.
 * Settle at the start until the distant terrain has finished installing.
 */
async function warmUp(stage: SceneStage, route: readonly RouteFrame[], clock: FrameClock, finish: () => void | Promise<void>) {
  for (const [index, { view, eye, target }] of route.entries()) {
    const tick = clock.next(view)
    stage.draw(tick.view, eye, target, tick.clock, index % LIGHT_REFRESH_FRAMES === 0)
    if ((index + 1) % 16 === 0) await finish()
  }
  const { view, eye, target } = route[0]
  for (let frame = 0; frame < MAX_WARMUP_FRAMES && (frame < SETTLE_FRAMES || stage.renderer.stats.overviewWork); frame++) {
    const tick = clock.next(view)
    stage.draw(tick.view, eye, target, tick.clock, frame % LIGHT_REFRESH_FRAMES === 0)
  }
  await finish()
}

/** Drain the queue that actually rendered the scene. The input canvas stays on WebGL even during WebGPU runs. */
function completion(stage: SceneStage) {
  const { output, webGpuDevice } = stage.renderer
  if (webGpuDevice) return () => webGpuDevice.queue.onSubmittedWorkDone()
  const gl = output.getContext('webgl2')!
  const pixel = new Uint8Array(4)
  return () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
}

/** Prepare the same route and warm-up for timing and image checks. */
async function prepareProfile(stage: SceneStage, scene: BuiltScene, spec: string, options: BenchOptions, clock: FrameClock,
  bundles?: RenderBundles) {
  const { frames, batch } = options
  const { name, graphics } = parseProfile(spec)
  const views = scene.views.map(view => ({ ...view, graphics: { ...view.graphics, ...graphics } }))
  const route = routeFrames(views, frames)
  stage.prepare(route[0].view)
  if (options.webgpu && stage.renderer.engine !== 'webgpu') {
    await stage.renderer.useWebGpu(error => { throw error }, {
      terrainSubmission: bundles?.submit, batchTerrain: options.batchTerrain, nativeTerrain: options.nativeTerrain,
    })
  }
  checkTerrain(stage.renderer, options.nativeTerrain)
  const finish = completion(stage)
  await warmUp(stage, route, clock, finish)
  bundles?.reset()
  return { stage, name, clock, route, finish, frames, batch, bundles }
}

type Flight = Awaited<ReturnType<typeof prepareProfile>>

/** Fly the scene's views as one route per graphics profile and report frame time percentiles. */
async function measureProfile({ stage, name, clock, route, finish, frames, batch, bundles }: Flight) {
  const cpu: number[] = [], total: number[] = []
  const phases = new PhaseTotals()
  let batchStart = 0
  let calls = 0, triangles = 0, shadows = 0, reflections = 0, mirrorCalls = 0, mirrorTriangles = 0
  for (const [index, { view, eye, target }] of route.entries()) {
    const tick = clock.next(view)
    const start = performance.now()
    if (index % batch === 0) batchStart = start
    stage.draw(tick.view, eye, target, tick.clock, index % LIGHT_REFRESH_FRAMES === 0)
    const submitted = performance.now()
    if ((index + 1) % batch === 0) {
      await finish()
      total.push((performance.now() - batchStart) / batch)
    }
    cpu.push(submitted - start)
    const stats = stage.renderer.stats
    calls += stats.calls
    triangles += stats.triangles
    shadows += Number(stats.shadows)
    if (stats.reflection) {
      reflections++
      mirrorCalls += stats.mirror.calls
      mirrorTriangles += stats.mirror.triangles
    }
    phases.add(stats.renderTimes)
  }
  const { width, height } = stage.renderer.stats
  const seconds = frames * FRAME_SECONDS
  return { profile: name, width, height, frame: summarize(total), cpu: summarize(cpu),
    calls: Math.round(calls / frames), triangles: Math.round(triangles / frames),
    mirror: { calls: Math.round(mirrorCalls / Math.max(1, reflections)), triangles: Math.round(mirrorTriangles / Math.max(1, reflections)) },
    shadowsPerSecond: Math.round(shadows / seconds * 10) / 10, reflectionsPerSecond: Math.round(reflections / seconds * 10) / 10,
    bundles: bundles && { ...bundles.stats }, phases: phases.means(), samples: { frame: total, cpu } }
}

/** Run each requested graphics profile on one shared stage. */
async function runProfiles<T>(scene: BuiltScene, options: BenchOptions, fly: (flight: Flight) => Promise<T>) {
  const stage = new SceneStage(scene, options.width, options.height)
  // One clock for all profiles: a fresh one would run time backwards and skip the shadow and mirror cadences.
  const clock = new FrameClock(stage)
  const bundles = options.bundles ? new RenderBundles() : undefined
  const profiles = []
  let nativeTerrain = false
  for (const spec of options.profiles) {
    const flight = await prepareProfile(stage, scene, spec, options, clock, bundles)
    profiles.push(await fly(flight))
    nativeTerrain = checkTerrain(stage.renderer, options.nativeTerrain)
  }
  const { engine, webGpuDevice } = stage.renderer
  const gpu = webGpuDevice ? webGpuDevice.adapterInfo?.description || 'WebGPU' : stage.renderer.gpuName
  const batchTerrain = engine === 'webgpu' && !nativeTerrain && (options.batchTerrain ?? DEFAULT_TERRAIN_BATCHING)
  return { report: scene.report, gpu, engine, nativeTerrain, batchTerrain, batch: options.batch, frames: options.frames, profiles }
}

export function measure(scene: BuiltScene, options: BenchOptions) {
  return runProfiles(scene, options, measureProfile)
}

/** Capture each frame before the browser presents its canvas. Readback runs outside the timing loop. */
export function checkPixels(scene: BuiltScene, options: BenchOptions) {
  return runProfiles(scene, options, async ({ stage, name, clock, route, batch, finish, bundles }) => {
    if (stage.renderer.engine !== 'webgpu') throw new Error('Die Bildprüfung erfordert WebGPU.')
    const { output } = stage.renderer
    const { width, height } = output
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d', { willReadFrequently: true })!
    context.globalCompositeOperation = 'copy'
    const hashes = []
    for (const [index, { view, eye, target }] of route.entries()) {
      const tick = clock.next(view)
      stage.draw(tick.view, eye, target, tick.clock, index % LIGHT_REFRESH_FRAMES === 0)
      context.drawImage(output, 0, 0)
      const { data } = context.getImageData(0, 0, width, height)
      const hash = await crypto.subtle.digest('SHA-256', data)
      hashes.push(Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join(''))
      if ((index + 1) % batch === 0) await finish()
    }
    return { profile: name, width, height, hashes, bundles: bundles && { ...bundles.stats } }
  })
}
