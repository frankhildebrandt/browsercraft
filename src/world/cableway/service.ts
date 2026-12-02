import type { Vec3 } from '../grid'
import type { MetroRide } from '../metro/network'
import { CABLEWAY_ROPE_HEIGHT, cablePoint, cablewayOffset, cablewayYaw, type CablewayRoute } from './route'
import { CABLEWAY_RETURN_OFFSET, CABLEWAY_TERMINAL_LENGTH, terminalRopePoint } from './rope-loop'

export interface CablewayRide { kind: 'cableway'; line: number; car: number; seat: number }
export type TransitRide = MetroRide | CablewayRide
export type CablewayStation = 'valley' | 'mountain'
export type CablewayAction = { type: 'cableway-board'; line: number; station: CablewayStation } | { type: 'cableway-exit' }
export const CABLEWAY_SEATS = 4
export const CABLEWAY_DWELL = 8
export const CABLEWAY_CARS = [0, 1, 2, 3] as const

const acceleration = 3
const terminalSpeedRatio = .5
const terminalDistance = CABLEWAY_TERMINAL_LENGTH / terminalSpeedRatio

export interface CablewayFrame {
  position: Vec3
  yaw: number
  station?: CablewayStation
  progress?: number
  descending: boolean
}

export function isCablewayRide(ride?: TransitRide): ride is CablewayRide {
  return !!ride && 'kind' in ride && ride.kind === 'cableway'
}

interface Timetable {
  span: number
  speed: number
  uphill: number
  downhill: number
  mountainArrival: number
  period: number
  headway: number
}
const timetables = new WeakMap<CablewayRoute, Timetable>()

/** Stagger each cabin evenly around the loop and slow it down while it rounds a terminal wheel. */
export function cablewayTimetable(route: CablewayRoute) {
  const cached = timetables.get(route)
  if (cached) return cached
  let length = 0
  for (let i = 1; i < route.nodes.length; i++) {
    const [x, y, z] = route.nodes[i], [px, py, pz] = route.nodes[i - 1]
    length += Math.hypot(x - px, y - py, z - pz)
  }
  const span = Math.hypot(route.mountain[0] - route.valley[0], route.mountain[2] - route.valley[2])
  const uphill = Math.max(12, length / 7 + acceleration)
  const speed = span / (uphill - acceleration)
  const downhill = uphill + 2 * terminalDistance / speed
  const mountainArrival = CABLEWAY_DWELL + uphill
  const period = mountainArrival + CABLEWAY_DWELL + downhill
  const timetable = { span, speed, uphill, downhill, mountainArrival, period, headway: period / CABLEWAY_CARS.length }
  timetables.set(route, timetable)
  return timetable
}

function cabinPhase({ period, headway }: Timetable, time: number, car: number) {
  const phase = (time + car * headway) % period
  return phase < 0 ? phase + period : phase
}

/** Find the cabin at the platform or the wait until its next arrival on the island clock. */
export function cablewayArrival(route: CablewayRoute, station: CablewayStation, time: number) {
  const timetable = cablewayTimetable(route)
  const arrival = station === 'valley' ? 0 : timetable.mountainArrival
  let wait = Infinity
  for (const car of CABLEWAY_CARS) {
    const until = arrival - cabinPhase(timetable, time, car)
    if (until <= 0 && until > -CABLEWAY_DWELL) return { car, wait: 0 }
    wait = Math.min(wait, until > 0 ? until : timetable.period + until)
  }
  return { car: undefined, wait }
}

function cruisingSeconds(elapsed: number, duration: number) {
  if (elapsed < acceleration) return elapsed ** 2 / (2 * acceleration)
  if (elapsed <= duration - acceleration) return elapsed - acceleration / 2
  return duration - acceleration - (duration - elapsed) ** 2 / (2 * acceleration)
}

function turning(route: CablewayRoute, yaw: number, station: CablewayStation, distance: number): CablewayFrame {
  const mountain = station === 'mountain'
  const { across, along, angle } = terminalRopePoint(mountain ? distance : CABLEWAY_TERMINAL_LENGTH - distance)
  const back = mountain ? 1 : -1
  return { position: cablewayOffset(route[station], yaw, across, back * along), yaw: yaw - back * angle, descending: true }
}

/** Supply the same moving cabin and the same open-door interval to room, client and renderer. */
export function cablewayFrame(route: CablewayRoute, time: number, car = 0): CablewayFrame {
  const timetable = cablewayTimetable(route)
  const { span, speed, uphill, downhill, mountainArrival } = timetable
  const yaw = cablewayYaw(route), phase = cabinPhase(timetable, time, car)
  const descending = phase >= mountainArrival
  const elapsed = phase - (descending ? mountainArrival : 0) - CABLEWAY_DWELL
  if (elapsed < 0) {
    const station = descending ? 'mountain' : 'valley'
    return { position: route[station], yaw, station, progress: descending ? 1 : 0, descending }
  }
  const distance = speed * cruisingSeconds(elapsed, descending ? downhill : uphill)
  if (descending && distance < terminalDistance) return turning(route, yaw, 'mountain', distance * terminalSpeedRatio)
  if (descending && distance > terminalDistance + span) {
    return turning(route, yaw, 'valley', (distance - terminalDistance - span) * terminalSpeedRatio)
  }
  const progress = descending ? 1 - (distance - terminalDistance) / span : distance / span
  const [x, y, z] = cablePoint(route, progress)
  const position = cablewayOffset([x, y - CABLEWAY_ROPE_HEIGHT, z], yaw, descending ? CABLEWAY_RETURN_OFFSET : 0)
  return { position, yaw: descending ? yaw - Math.PI : yaw, progress, descending }
}

export function cablewaySeat({ position, yaw }: CablewayFrame, seat: number) {
  return cablewayOffset(position, yaw, seat % 2 === 0 ? -.48 : .48, seat < 2 ? -.74 : .74)
}

export function cablewayPlatform(route: CablewayRoute, station: CablewayStation, along = 0) {
  return cablewayOffset(route[station], cablewayYaw(route), 2.7, along)
}

export function atCablewayDoor(route: CablewayRoute, station: CablewayStation, position: Vec3) {
  const [x, y, z] = route[station], [px, py, pz] = position
  const yaw = cablewayYaw(route), sin = Math.sin(yaw), cos = Math.cos(yaw)
  const across = (px - x) * cos - (pz - z) * sin
  const along = (px - x) * sin + (pz - z) * cos
  return Math.abs(y - py) < .45 && across >= 1.35 && across <= 4.65 && Math.abs(along) <= 2.5
}
