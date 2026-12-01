import type { Vec3 } from '../grid'
import type { MetroRide } from '../metro/network'
import { CABLEWAY_ROPE_HEIGHT, cablePoint, type CablewayRoute } from './route'

export interface CablewayRide { kind: 'cableway'; line: number; seat: number }
export type TransitRide = MetroRide | CablewayRide
export type CablewayStation = 'valley' | 'mountain'
export type CablewayAction = { type: 'cableway-board'; line: number; station: CablewayStation } | { type: 'cableway-exit' }
export const CABLEWAY_SEATS = 4
export const CABLEWAY_DWELL = 8

export function isCablewayRide(ride?: TransitRide): ride is CablewayRide {
  return !!ride && 'kind' in ride && ride.kind === 'cableway'
}

export function cablewayYaw(route: CablewayRoute) {
  return Math.atan2(route.mountain[0] - route.valley[0], route.mountain[2] - route.valley[2])
}

const runningTimes = new WeakMap<CablewayRoute, number>()

/** Allow a gentle acceleration and deceleration at each end of the cable. */
export function cablewayRunningTime(route: CablewayRoute) {
  let duration = runningTimes.get(route)
  if (duration !== undefined) return duration
  let length = 0
  for (let i = 1; i < route.nodes.length; i++) {
    const [x, y, z] = route.nodes[i], [px, py, pz] = route.nodes[i - 1]
    length += Math.hypot(x - px, y - py, z - pz)
  }
  duration = Math.max(12, length / 7 + 3)
  runningTimes.set(route, duration)
  return duration
}

/** Client, renderer and room use the same island clock and endpoint dwell windows. */
export function cablewayFrame(route: CablewayRoute, time: number) {
  const running = cablewayRunningTime(route)
  const half = running + CABLEWAY_DWELL, period = 2 * half
  const remainder = time % period, phase = remainder < 0 ? remainder + period : remainder
  const descending = phase >= half
  const elapsed = Math.max(0, phase - (descending ? half : 0) - CABLEWAY_DWELL)
  const ramp = 3
  const distance = elapsed < ramp ? elapsed * elapsed / (2 * ramp) :
    elapsed <= running - ramp ? elapsed - ramp / 2 :
      running - ramp - (running - elapsed) ** 2 / (2 * ramp)
  const progress = descending ? 1 - distance / (running - ramp) : distance / (running - ramp)
  const [x, y, z] = cablePoint(route, progress)
  const station: CablewayStation | undefined = elapsed > 0 ? undefined : descending ? 'mountain' : 'valley'
  return { position: [x, y - CABLEWAY_ROPE_HEIGHT, z] as Vec3, station, progress, descending }
}

function offset(route: CablewayRoute, [x, y, z]: Vec3, across: number, along: number): Vec3 {
  const yaw = cablewayYaw(route), sin = Math.sin(yaw), cos = Math.cos(yaw)
  return [x + cos * across + sin * along, y, z - sin * across + cos * along]
}

export function cablewaySeat(route: CablewayRoute, time: number, seat: number) {
  return offset(route, cablewayFrame(route, time).position, seat % 2 === 0 ? -.48 : .48, seat < 2 ? -.74 : .74)
}

export function cablewayPlatform(route: CablewayRoute, station: CablewayStation, along = 0) {
  return offset(route, route[station], 2.7, along)
}

export function atCablewayDoor(route: CablewayRoute, station: CablewayStation, position: Vec3) {
  const [x, y, z] = cablewayPlatform(route, station)
  return Math.abs(y - position[1]) < .45 && Math.hypot(x - position[0], z - position[2]) <= 1.4
}
