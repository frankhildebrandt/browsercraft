import type { Vec3 } from '../world/grid'
import { ISLAND_SEPARATION, chartDistance, islandPosition, linerReach } from '../world/sea-chart'
import type { ChartPoint, Destination } from '../world/sea-chart'
import type { WeatherFrame } from '../world/weather'
import type { IslandMoment } from './island-clock'
import type { Pose } from './player'
import type { CrossingView } from './voyage'
import { mix, smooth } from 'slop3.js/animation/interpolation'

/** Seconds the camera takes to rise off the bridge before the sea haze closes over the harbour. */
const CAST_OFF = 9
/** Seconds the haze takes to lift over the new harbour while the camera settles on the bridge again. */
const MAKE_FAST = 9
const HAZE_SECONDS = 2.8
const CRANE_HEIGHT = 52
const CRANE_BACK = 76
const CRANE_PITCH = -.46
const SEA_SPEED = 11.5
const clamp = (t: number) => Math.min(1, Math.max(0, t))

export type PassageView = CrossingView & { eye: Vec3; yaw: number; pitch: number; progress: number; arrivalProgress: number }

/**
 * A crossing aboard the ocean liner. The moored ship is part of each island, so the passage is told by the camera:
 * it cranes up from the wheelhouse, the harbour sinks into sea haze, and the haze lifts over the liner's berth at
 * the destination, where the camera comes down to the helm again.
 */
export class LinerPassage {
  phase: 'departure' | 'sea' | 'arrival' = 'departure'
  failure?: string
  accepted = false
  skipping = false
  seconds = 0
  readonly exploring: boolean
  readonly duration: number
  private elapsed = 0
  private readonly seaSeconds: number

  constructor(readonly destination: Destination, origin: ChartPoint, readonly departureWeather: WeatherFrame,
    readonly departureEnvironment: IslandMoment) {
    this.exploring = 'explore' in destination
    const distance = 'code' in destination ? chartDistance(origin, islandPosition(destination.location)) :
      (linerReach.searchStart + linerReach.searchEnd) / 2
    this.seaSeconds = mix(10, 26, clamp((distance - ISLAND_SEPARATION) / (linerReach.range - ISLAND_SEPARATION)))
    this.duration = CAST_OFF + this.seaSeconds + MAKE_FAST
  }

  get title() { return 'name' in this.destination ? this.destination.name : 'Unkartierte Gewässer' }
  get berthing() { return this.phase === 'arrival' }

  /** Name the leg under way for the passage display. */
  label(source: string) {
    if (this.phase === 'departure') return `Leinen los in ${source}`
    if (this.phase === 'sea') return this.exploring ? 'Volle Fahrt ins Unkartierte' : 'Auf hoher See'
    return this.failure ? 'Rückkehr an den Ozeankai' : 'Festmachen am Ozeankai'
  }

  /** Step the passage. `ready` tells that the island to arrive at is loaded around the helm. */
  advance(dt: number, ready: boolean): 'transfer' | 'landed' | undefined {
    this.seconds += dt
    this.elapsed += dt
    if (this.phase === 'departure' && (this.skipping || this.elapsed >= CAST_OFF)) {
      this.phase = 'sea'
      this.elapsed = 0
      return 'transfer'
    }
    if (this.phase === 'sea' && (this.accepted || this.failure) && ready && (this.skipping || this.elapsed >= this.seaSeconds)) {
      if (this.skipping) return 'landed'
      this.phase = 'arrival'
      this.elapsed = 0
    }
    if (this.phase === 'arrival' && ((this.skipping && ready) || this.elapsed >= MAKE_FAST)) return 'landed'
  }

  /** The shot for this frame, craned off the helmsman's own camera on whichever island is loaded. */
  view(helm: Pose): PassageView {
    const { phase, elapsed } = this
    const departure = phase === 'departure', sea = phase === 'sea'
    const lift = departure ? smooth(elapsed / CAST_OFF) : sea ? 1 : 1 - smooth(elapsed / MAKE_FAST)
    const shot = crane(helm, lift, sea ? elapsed * SEA_SPEED : 0)
    const seaMist = departure ? smooth((elapsed - CAST_OFF + HAZE_SECONDS) / HAZE_SECONDS) :
      sea ? 1 - .5 * Math.sin(Math.PI * clamp(elapsed / this.seaSeconds)) ** 2 : 1 - smooth(elapsed / (MAKE_FAST * .55))
    const done = departure ? elapsed : sea ? CAST_OFF + Math.min(elapsed, this.seaSeconds) : CAST_OFF + this.seaSeconds + elapsed
    return {
      ...shot, seaMist, land: sea ? 0 : 1, skyTurn: 0, skyOrigin: [shot.eye[0], shot.eye[2]],
      rider: { pose: helm, motion: 'Idle', visible: false },
      progress: clamp(done / this.duration), arrivalProgress: phase === 'arrival' ? clamp(elapsed / MAKE_FAST) : 0,
    }
  }
}

/**
 * Raise the camera above and behind a pose. It climbs steeply first, to clear the funnels abaft the bridge, and
 * `ahead` carries it forward over the open sea.
 */
function crane({ position: [x, y, z], yaw, pitch }: Pose, lift: number, ahead: number) {
  const back = CRANE_BACK * lift * lift - ahead
  const eye: Vec3 = [x + Math.sin(yaw) * back, y + CRANE_HEIGHT * Math.sqrt(lift), z + Math.cos(yaw) * back]
  return { eye, yaw, pitch: mix(pitch, CRANE_PITCH, lift) }
}
