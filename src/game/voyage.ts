import { MOORED_BOAT } from '../world/dock'
import { WIDTH } from '../world/grid'
import type { Vec3 } from '../world/grid'
import { ISLAND_SEPARATION, SAILING_RANGE, SEARCH_END, SEARCH_START, chartDistance, islandPosition, pointOnCourse } from '../world/sea-chart'
import type { ChartPoint, Destination } from '../world/sea-chart'
import { clearWeather } from '../world/weather'
import type { WeatherFrame } from '../world/weather'
import type { Pose } from './player'
import type { IslandMoment } from './island-clock'
import { mix, smooth } from './interpolation'
import { approachLook, arrivalLook, bowShot, mixAngle, mixPoint } from './voyage-camera'

const BOARD_SECONDS = 1.6
const BERTH_SECONDS = 3.1
const DEPARTURE_SHARE = .30
const SEA_SHARE = .34
/** Normalized end speeds between which a cubic leg keeps accelerating, or braking, the whole way. */
const STEADY_LEG = [1.5, 3] as const
const clamp = (t: number) => Math.min(1, Math.max(0, t))
const openSea = (width: number) => Math.max(359, width / 2 + 210)

/**
 * Keep a planned leg speed (given its duration) or leg duration (given its speed) as close to the plan as a cubic leg
 * allows without surging past cruise speed or rowing backwards: speed × seconds stays within the steady range.
 */
function steadyLeg(planned: number, distance: number, given: number) {
  return Math.min(STEADY_LEG[1] * distance / given, Math.max(STEADY_LEG[0] * distance / given, planned))
}

/**
 * Raise the planned cruise speed until both coastal legs stay steady, assuming the destination pier lies as far
 * offshore as the departure pier. A farther pier lengthens the approach instead.
 */
function cruiseSpeed(planned: number, distance: number, departureSeconds: number, approachSeconds: number) {
  return Math.max(steadyLeg(planned, distance, departureSeconds), steadyLeg(planned, distance, approachSeconds))
}

export interface BoatFrame {
  position: Vec3
  heading: number
  wake: number
}

export interface VoyageView {
  boat: BoatFrame
  land: number
  seaMist: number
  skyTurn: number
  skyOrigin: [number, number]
  seaFrame?: { offset: [number, number]; blend: number }
  rider?: { pose: Pose; motion: 'Jump' | 'Idle'; visible: boolean }
}

/** A view of any crossing. A liner passage carries no boat frame and leaves the rowing boat at its mooring. */
export type CrossingView = Omit<VoyageView, 'boat'> & Partial<Pick<VoyageView, 'boat'>>

/** A cubic leg with matching speed at the join to the open-sea leg. */
function travel(t: number, launch: number, finish: number) {
  return t * (launch + t * (3 - 2 * launch - finish + t * (launch + finish - 2)))
}

export class Voyage {
  phase: 'departure' | 'sea' | 'arrival' = 'departure'
  failure?: string
  accepted = false
  skipping = false
  seconds = 0
  private elapsed = 0
  private arrivalStart = 0
  private arrivalDistance = 0
  private focus: Vec3 = [0, 42, 0]
  private landing: Vec3
  private readonly cameraSide: number
  private readonly departureSea: number
  private readonly departureSeconds: number
  private readonly seaSeconds: number
  private readonly plannedApproachSeconds: number
  private approachSeconds: number
  private readonly cruiseSpeed: number
  readonly duration: number
  readonly exploring: boolean

  constructor(readonly destination: Destination, departureTime: number, private readonly source = MOORED_BOAT,
    origin: ChartPoint = [0, 0], readonly departureWeather: WeatherFrame = clearWeather, sourceWidth: number = WIDTH,
    readonly departureEnvironment: IslandMoment = { time: departureTime, weatherTime: 0, windTravel: [0, 0] },
    private readonly sourceFocus?: Vec3, private readonly boardingCamera?: Pose) {
    const [fromX] = origin
    const [toX, toZ] = 'code' in destination ? islandPosition(destination.location) :
      pointOnCourse(origin, destination.explore, (SEARCH_START + SEARCH_END) / 2)
    this.exploring = 'explore' in destination
    this.cameraSide = Math.sign(toX - fromX) || 1
    this.landing = source
    this.departureSea = openSea(sourceWidth)
    const distance = chartDistance(origin, [toX, toZ])
    const range = clamp((distance - ISLAND_SEPARATION) / (SAILING_RANGE - ISLAND_SEPARATION))
    this.duration = mix(30, 90, range)
    this.departureSeconds = this.duration * DEPARTURE_SHARE
    this.seaSeconds = this.duration * SEA_SHARE
    this.approachSeconds = this.plannedApproachSeconds = this.duration - this.departureSeconds - this.seaSeconds - BERTH_SECONDS
    this.cruiseSpeed = cruiseSpeed(mix(620, 1200, range) / this.duration, this.departureSea - source[2],
      this.departureSeconds, this.plannedApproachSeconds)
  }

  get title() { return 'name' in this.destination ? this.destination.name : 'Unkartierte Gewässer' }
  get berthing() { return this.phase === 'arrival' && this.elapsed > this.approachSeconds }

  advance(dt: number, ready: boolean, landing: Vec3 = this.source, width: number = WIDTH, focus?: () => Vec3): 'transfer' | 'landed' | undefined {
    const previous = this.elapsed
    this.seconds += dt
    this.elapsed += dt
    if (this.phase === 'departure' && (this.skipping || this.elapsed >= this.departureSeconds)) {
      this.phase = 'sea'
      this.elapsed = this.skipping ? 0 : this.elapsed - this.departureSeconds
      return 'transfer'
    }
    if (this.phase === 'sea' && (this.accepted || this.failure) && ready && (this.skipping || this.elapsed >= this.seaSeconds)) {
      if (this.skipping) return 'landed'
      const overrun = previous <= this.seaSeconds ? this.elapsed - this.seaSeconds : 0
      this.arrivalStart = this.departureSea + (this.elapsed - overrun) * this.cruiseSpeed
      this.arrivalDistance = openSea(width) - landing[2]
      this.approachSeconds = steadyLeg(this.plannedApproachSeconds, this.arrivalDistance, this.cruiseSpeed)
      this.landing = landing
      this.focus = focus?.() ?? this.focus
      this.phase = 'arrival'
      this.elapsed = overrun
    }
    if (this.phase === 'arrival' && ((this.skipping && ready) || this.elapsed >= this.approachSeconds + BERTH_SECONDS)) return 'landed'
  }

  /** Keep boat travel in one forward frame, even while the island scene changes. */
  frame() {
    const [x, y, z] = this.source
    const departure = this.phase === 'departure'
    const sea = this.phase === 'sea'
    const leg = clamp(this.elapsed / (departure ? this.departureSeconds : this.approachSeconds))
    const distance = this.departureSea - z
    const position: Vec3 = [x, y, departure ? z + distance * travel(leg, 0, this.cruiseSpeed * this.departureSeconds / distance) :
      sea ? this.departureSea + this.elapsed * this.cruiseSpeed :
        this.arrivalStart + this.arrivalDistance * travel(leg, this.cruiseSpeed * this.approachSeconds / this.arrivalDistance, 0)]
    const boat: BoatFrame = { position, heading: 0, wake: departure ? smooth(leg * 4) : sea ? 1 : 1 - smooth((leg - .52) / .48) }
    const search = this.exploring && sea ? smooth(this.elapsed / 1.5) * (1 - smooth((this.elapsed / this.seaSeconds - .66) / .34)) : 0
    const shot = bowShot(boat.position, this.cameraSide, departure ? 1 - smooth(leg / .82) : 0, search, this.seconds * .62)
    if (departure && this.sourceFocus) {
      const coast = approachLook(shot.eye, this.sourceFocus)
      const lookBack = .88 * (1 - smooth((leg - .20) / .49))
      shot.yaw = mixAngle(shot.yaw, coast.yaw, lookBack)
      shot.pitch = mix(shot.pitch, coast.pitch, lookBack)
    }
    if (departure && this.boardingCamera && this.elapsed < BOARD_SECONDS) {
      const { position, yaw, pitch } = this.boardingCamera
      const board = smooth(this.elapsed / BOARD_SECONDS)
      shot.eye = mixPoint(position, shot.eye, board)
      shot.eye[1] += Math.sin(Math.PI * board) * 2.4
      shot.yaw = mixAngle(yaw, shot.yaw, board)
      shot.pitch = mix(pitch, shot.pitch, board)
    }
    const progress = departure ? this.elapsed / this.duration : sea ? DEPARTURE_SHARE + SEA_SHARE * clamp(this.elapsed / this.seaSeconds) :
      DEPARTURE_SHARE + SEA_SHARE + (1 - DEPARTURE_SHARE - SEA_SHARE) * clamp(this.elapsed / (this.approachSeconds + BERTH_SECONDS))
    const land = departure ? 1 - smooth((leg - .64) / .33) : sea ? 0 : 1
    const seaMist = departure ? 0 : sea ? smooth((this.elapsed - this.seaSeconds + 3.2) / 3.2) :
      1 - smooth((leg - .13) / .34)
    return { ...shot, boat, land, seaMist, progress, arrivalProgress: departure || sea ? 0 : leg }
  }

  /** Rebase the entire shot offshore, and hand off to the player's camera at the pier. */
  islandFrame(landingCamera?: Pose, playerPose?: Pose): VoyageView & {
    eye: Vec3; yaw: number; pitch: number; progress: number; arrivalProgress: number
  } {
    const frame = this.frame()
    const skyOrigin: [number, number] = [frame.eye[0], frame.eye[2]]
    if (this.phase !== 'arrival') return { ...frame, skyTurn: 0, skyOrigin }

    const [x, y, z] = this.landing
    const rebase = ([px, py, pz]: Vec3): Vec3 => [x - (px - this.source[0]), y + py - this.source[1],
      z + this.arrivalDistance - (pz - this.arrivalStart)]
    const boat: BoatFrame = { ...frame.boat, heading: Math.PI,
      position: frame.arrivalProgress === 1 ? this.landing : rebase(frame.boat.position) }
    let eye = rebase(frame.eye), yaw = frame.yaw + Math.PI, pitch = frame.pitch
    const { arrivalProgress: leg } = frame
    const focus = arrivalLook(eye, this.landing, this.focus, leg)
    const reveal = smooth(leg / .26)
    yaw = mixAngle(yaw, focus.yaw, reveal)
    pitch = mix(pitch, focus.pitch, reveal)
    let rider: VoyageView['rider']
    if (landingCamera && this.berthing) {
      const berth = clamp((this.elapsed - this.approachSeconds) / BERTH_SECONDS)
      const ashore = smooth(berth)
      eye = mixPoint(eye, landingCamera.position, ashore)
      eye[1] += 1.8 * Math.sin(Math.PI * ashore) ** 2
      yaw = mixAngle(yaw, landingCamera.yaw, ashore)
      pitch = mix(pitch, landingCamera.pitch, ashore)
      if (playerPose) rider = dockRider(playerPose, boat, eye, berth)
    }
    const blend = smooth(leg / .22)
    // The old sea plane is the inverse of the fixed half-turn and translation into the new island.
    const seaFrame = { offset: [x + this.source[0], z + this.arrivalDistance + this.arrivalStart] as [number, number],
      blend: 1 - smooth((leg - .04) / .30) }
    return { ...frame, boat, eye, yaw, pitch, rider, skyTurn: Math.PI * (1 - blend),
      skyOrigin: [mix(skyOrigin[0], eye[0], blend), mix(skyOrigin[1], eye[2], blend)], seaFrame }
  }
}

/** Move the rower onto the protected landing pad while the camera follows behind. */
function dockRider(landing: Pose, boat: BoatFrame, eye: Vec3, berth: number): VoyageView['rider'] {
  if (berth < .13) return
  const crossing = clamp((berth - .13) / .55)
  const [x, y, z] = boat.position
  const position = mixPoint([x, y + .36, z - .24], landing.position, smooth(crossing))
  position[1] += 1.35 * Math.sin(crossing * Math.PI)
  const yaw = mixAngle(boat.heading, landing.yaw, smooth(crossing / .42))
  return { pose: { ...landing, position, yaw }, motion: crossing < 1 ? 'Jump' : 'Idle',
    visible: Math.hypot(eye[0] - position[0], eye[2] - position[2]) > 1.2 }
}
