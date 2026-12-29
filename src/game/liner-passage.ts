import type { Vec3 } from '../world/grid'
import { ISLAND_SEPARATION, chartDistance, islandPosition, linerReach } from '../world/sea-chart'
import type { ChartPoint, Destination } from '../world/sea-chart'
import type { WeatherFrame } from '../world/weather'
import type { IslandMoment } from './island-clock'
import { abeam, ahead, fairway, gatherWay, steamOn } from './liner-track'
import type { LinerBerth, LinerFrame } from './liner-track'
import { Passage } from './passage'
import type { Pose } from './player'
import type { CrossingView } from './voyage'
import { mixAngle } from './voyage-camera'
import { mix, smooth } from 'slop3.js/animation/interpolation'

/** Seconds from the first turn of the camera until the sea haze has closed over the harbour astern. */
const CAST_OFF = 16
/** Seconds from the haze lifting over the new harbour until the camera stands on the bridge again. */
const MAKE_FAST = 16
/** Seconds the camera takes between the wheelhouse and its place above the ship. */
const CRANE_SECONDS = 3.2
/** Seconds in which the sailing model and the moored ship change places. */
const SWAP_SECONDS = .7
/** Seconds she is under way inside a harbour, gathering way or losing it. */
const HARBOUR_RUN = CAST_OFF - CRANE_SECONDS
const HAZE_SECONDS = 2.8
/** Share of the sea haze that clears in the middle of the crossing. */
const SEA_CLEARING = .7
const CRANE_HEIGHT = 52
const CRANE_BACK = 76
const CRANE_PITCH = -.46
/** How far the risen camera stands off to port, clear of the smoke over the funnels. */
const CRANE_ASIDE = 24
/** How far the camera falls back, sidesteps over the quay and climbs while the ship is under way in the harbour. */
const PULL_BACK = 170
const PULL_ASIDE = 20
const PULL_UP = 26
/** Level above the waterline the camera keeps in view on the ship. */
const DECKS = 24
const clamp = (t: number) => Math.min(1, Math.max(0, t))

export type PassageView = CrossingView & {
  eye: Vec3; yaw: number; pitch: number; progress: number; arrivalProgress: number
  /** The ship under way; absent while she can only be the moored ship of the island. */
  liner?: LinerFrame
}

interface Shot { eye: Vec3; yaw: number; pitch: number }

/**
 * A crossing aboard the ocean liner. The camera cranes up from the wheelhouse and stays over the quay while a model
 * of the ship takes the place of the moored one, is hauled off, gathers way and swings out to sea. On the open sea
 * the camera circles her in the haze. In the new harbour she comes in on the mirrored track, goes alongside and
 * gives her place back to the moored ship while the camera comes down to the helm again.
 */
export class LinerPassage extends Passage<'sea'> {
  readonly exploring: boolean
  /** Where she left the harbour haze behind, the start of her straight course over the open sea. */
  private offing?: LinerBerth

  constructor(readonly destination: Destination, origin: ChartPoint, readonly departureWeather: WeatherFrame,
    readonly departureEnvironment: IslandMoment) {
    const distance = 'code' in destination ? chartDistance(origin, islandPosition(destination.location)) :
      (linerReach.searchStart + linerReach.searchEnd) / 2
    const crossing = mix(10, 26, clamp((distance - ISLAND_SEPARATION) / (linerReach.range - ISLAND_SEPARATION)))
    super('sea', CAST_OFF, crossing, MAKE_FAST)
    this.exploring = 'explore' in destination
  }

  get title() { return 'name' in this.destination ? this.destination.name : 'Unkartierte Gewässer' }

  /** Name the leg under way for the passage display. */
  label(source: string) {
    if (this.phase === 'departure') return `Leinen los in ${source}`
    if (this.phase === 'sea') return this.exploring ? 'Volle Fahrt ins Unkartierte' : 'Auf hoher See'
    return this.failure ? 'Rückkehr an den Ozeankai' : 'Festmachen am Ozeankai'
  }

  /**
   * The shot for this frame. `helm` is the helmsman's own camera and `berth` the liner's mooring on whichever island
   * is loaded; an island without a berth only gets the camera coming down to the passenger.
   */
  view(helm: Pose, berth?: LinerBerth): PassageView {
    const { phase, elapsed } = this
    const departure = phase === 'departure', sea = phase === 'sea'
    if (sea) this.offing ??= berth ? fairway(berth, gatherWay(HARBOUR_RUN, HARBOUR_RUN).run, 1, 1) : { position: helm.position, heading: helm.yaw }
    const liner = sea ? { ...steamOn(this.offing!, elapsed), way: 1, afloat: 1 } : berth && (departure ? leaving(berth, elapsed) : entering(berth, elapsed))
    const shot = sea ? seaShot(liner!, clamp(elapsed / this.crossing)) : departure
      ? harbourShot(helm, smooth(elapsed / CRANE_SECONDS), clamp((elapsed - CRANE_SECONDS) / HARBOUR_RUN), liner)
      : harbourShot(helm, 1 - smooth((elapsed - HARBOUR_RUN) / CRANE_SECONDS), clamp(1 - elapsed / HARBOUR_RUN), liner)
    const seaMist = departure ? smooth((elapsed - CAST_OFF + HAZE_SECONDS) / HAZE_SECONDS) :
      sea ? 1 - SEA_CLEARING * Math.sin(Math.PI * clamp(elapsed / this.crossing)) ** 2 : 1 - smooth(elapsed / (MAKE_FAST * .4))
    return {
      ...shot, liner, seaMist, land: sea ? 0 : 1, skyTurn: 0, skyOrigin: [shot.eye[0], shot.eye[2]],
      rider: { pose: helm, motion: 'Idle', visible: false },
      progress: this.progress, arrivalProgress: this.arrivalProgress,
    }
  }
}

/** The ship `elapsed` seconds after the camera left the wheelhouse: moored until it is up, then hauled off and away. */
function leaving(berth: LinerBerth, elapsed: number): LinerFrame {
  const under = elapsed - CRANE_SECONDS
  const { run, way } = gatherWay(under, HARBOUR_RUN)
  return { ...fairway(berth, run, smooth(under / (HARBOUR_RUN * .6)), 1), way,
    afloat: smooth((under + SWAP_SECONDS) / SWAP_SECONDS) }
}

/** The ship `elapsed` seconds into her arrival: losing way on the mirrored track until she lies alongside. */
function entering(berth: LinerBerth, elapsed: number): LinerFrame {
  const left = HARBOUR_RUN - elapsed
  const { run, way } = gatherWay(left, HARBOUR_RUN)
  return { ...fairway(berth, run, smooth(left / (HARBOUR_RUN * .6)), -1), way, afloat: 1 - smooth(-left / SWAP_SECONDS) }
}

/** Yaw and pitch of a camera at `eye` that looks at `target`. */
function lookAt(eye: Vec3, target: Vec3) {
  const x = target[0] - eye[0], z = target[2] - eye[2]
  return { yaw: Math.atan2(-x, -z), pitch: Math.atan2(target[1] - eye[1], Math.hypot(x, z)) }
}

/**
 * The camera over a harbour. `lift` raises it above and behind the helmsman and off to port, steeply at first to
 * clear the funnels abaft the bridge. `pull` then takes it further astern and out over the quay, where it turns
 * after the `ship`.
 */
function harbourShot({ position: [x, y, z], yaw, pitch }: Pose, lift: number, pull: number, ship?: LinerFrame): Shot {
  const out = ship ? smooth(pull) : 0
  const back = CRANE_BACK * lift * lift + PULL_BACK * out, aside = CRANE_ASIDE * lift * lift + PULL_ASIDE * out
  const [ax, az] = ahead(yaw), [sx, sz] = abeam(yaw)
  const eye: Vec3 = [x - ax * back - sx * aside, y + CRANE_HEIGHT * Math.sqrt(lift) + PULL_UP * out, z - az * back - sz * aside]
  const crane = mix(pitch, CRANE_PITCH, lift)
  if (!ship) return { eye, yaw, pitch: crane }
  const [bx, bz] = ahead(ship.heading), lead = mix(110, 30, out), follow = smooth(pull / .4)
  const aim = lookAt(eye, [ship.position[0] + bx * lead, ship.position[1] + DECKS, ship.position[2] + bz * lead])
  return { eye, yaw: mixAngle(yaw, aim.yaw, follow), pitch: mix(crane, aim.pitch, follow) }
}

/** The camera at sea, drawing round the ship from low off her starboard bow up to a look down her wake from the quarter. */
function seaShot({ position: [x, y, z], heading }: LinerFrame, leg: number): Shot {
  const round = smooth(leg), bearing = mix(.5, 2.4, round), range = mix(200, 150, round)
  const [ax, az] = ahead(heading), [sx, sz] = abeam(heading)
  const forward = Math.cos(bearing) * range, aside = Math.sin(bearing) * range
  const eye: Vec3 = [x + ax * forward + sx * aside, y + mix(30, 80, round), z + az * forward + sz * aside]
  return { eye, ...lookAt(eye, [x, y + DECKS, z]) }
}
