import { advanceDaylight } from '../../src/world/night-sky'
import type { BuiltScene, SceneView } from '../scenes/scene'
import { DEFAULT_TIME, SceneStage } from '../scenes/stage'
import { parseProfile } from './profile-spec'
import { routeFrames } from './route'
import type { RouteFrame } from './route'
import { PhaseTotals, summarize } from './stats'

export interface BenchOptions {
  width: number
  height: number
  frames: number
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
 * Prepare the route once from its first view, fly it unmeasured so every shader on the way is linked, then
 * settle at the start until the distant land has finished installing. Legs share the first view's setup.
 */
function warmUp(stage: SceneStage, route: readonly RouteFrame[], clock: FrameClock) {
  stage.prepare(route[0].view)
  for (const [index, { view, eye, target }] of route.entries()) {
    const tick = clock.next(view)
    stage.draw(tick.view, eye, target, tick.clock, index % LIGHT_REFRESH_FRAMES === 0)
  }
  const { view, eye, target } = route[0]
  for (let frame = 0; frame < MAX_WARMUP_FRAMES && (frame < SETTLE_FRAMES || stage.renderer.stats.overviewWork); frame++) {
    const tick = clock.next(view)
    stage.draw(tick.view, eye, target, tick.clock, frame % LIGHT_REFRESH_FRAMES === 0)
  }
}

/** Fly the scene's views as one route per graphics profile and report frame time percentiles. */
function measureProfile(stage: SceneStage, scene: BuiltScene, spec: string, frames: number, clock: FrameClock) {
  const { name, graphics } = parseProfile(spec)
  const views = scene.views.map(view => ({ ...view, graphics: { ...view.graphics, ...graphics } }))
  const route = routeFrames(views, frames)
  const gl = stage.canvas.getContext('webgl2')!
  const pixel = new Uint8Array(4)
  // Reading one pixel waits for the GPU: after the warm-up it drains the queue, per frame it closes the sample.
  const finish = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
  warmUp(stage, route, clock)
  finish()
  const cpu: number[] = [], total: number[] = []
  const phases = new PhaseTotals()
  let calls = 0, triangles = 0, shadows = 0, reflections = 0, mirrorCalls = 0, mirrorTriangles = 0
  for (const [index, { view, eye, target }] of route.entries()) {
    const tick = clock.next(view)
    const start = performance.now()
    stage.draw(tick.view, eye, target, tick.clock, index % LIGHT_REFRESH_FRAMES === 0)
    const submitted = performance.now()
    finish()
    total.push(performance.now() - start)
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
    phases: phases.means(), samples: { frame: total, cpu } }
}

/** Page runner for the benchmark: measure every requested graphics profile on one shared stage. */
export function measure(scene: BuiltScene, options: BenchOptions) {
  const stage = new SceneStage(scene, options.width, options.height)
  const gl = stage.canvas.getContext('webgl2')!
  const debug = gl.getExtension('WEBGL_debug_renderer_info')
  const gpu = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) as string : gl.getParameter(gl.RENDERER) as string
  // One clock for all profiles: a fresh one would run time backwards and skip the shadow and mirror cadences.
  const clock = new FrameClock(stage)
  const profiles = options.profiles.map(spec => measureProfile(stage, scene, spec, options.frames, clock))
  return { report: scene.report, gpu, frames: options.frames, profiles }
}
