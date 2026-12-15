import { StopCycle } from 'slop3.js/animation/stop-cycle'
import { Travel } from 'slop3.js/animation/travel'
import { Path2 } from 'slop3.js/geometry/path'
import type { Vec3 } from '../grid'
import type { MetroLine, MetroRide } from './network'
import { metroWagonGap } from './network'
import { railHeight } from './grades'
import { metroTurnRadius, pointOnTurn, railTurn, type RailTurn } from './rail-turn'

const DWELL = 5
const MAX_SPEED = 72
const ACCELERATION = 30
const MIN_RIDE_SECONDS = 8
const HEADWAY = 23
export const METRO_SEATS = 6

export interface MetroFrame { position: Vec3; yaw: number; pitch?: number; stop?: number; returning?: true }
const limits = { speed: MAX_SPEED, acceleration: ACCELERATION, minimumDuration: MIN_RIDE_SECONDS }

/** Position and door state are pure functions of the island clock. */
export class MetroTimetable {
  readonly period: number
  readonly cars: number
  private readonly path: Path2
  private readonly cycle: StopCycle<number>
  private readonly legs: Travel[]
  private readonly corners: (RailTurn | undefined)[]
  private readonly primaryCars: number
  private readonly reverse?: MetroTimetable

  constructor(readonly line: MetroLine) {
    const { track, stops } = line
    this.path = new Path2(track)
    this.corners = track.map((_, i) => railTurn(track, i, metroTurnRadius(line.threeWagons)))
    const { offsets, length } = this.path
    this.legs = stops.map(({ point }, i) => {
      const end = offsets[stops[i + 1]?.point] ?? length
      return new Travel(end - offsets[point], limits)
    })
    this.cycle = new StopCycle(stops.map(({ id }, i) => ({ id, dwell: DWELL, travel: this.legs[i].duration })))
    this.period = this.cycle.period
    this.primaryCars = Math.max(1, Math.ceil(this.period / HEADWAY))
    if (line.reverse) this.reverse = new MetroTimetable({ ...line, ...line.reverse, reverse: undefined })
    this.cars = this.primaryCars + (this.reverse?.cars ?? 0)
  }

  frame(car: number, time: number, wagon = 0): MetroFrame {
    if (this.reverse && car >= this.primaryCars) return this.reverse.frame(car - this.primaryCars, time, wagon)
    const { index, elapsed, atStation } = this.cycle.at(time + this.shift(car))
    const visit = this.line.stops[index]
    const distance = this.path.offsets[visit.point] + this.legs[index].at(elapsed) + wagon * metroWagonGap(this.line.style)
    const [x, z] = this.point(distance)
    const [ax, az] = this.point(distance - .9), [bx, bz] = this.point(distance + .9)
    const y = railHeight(this.line, x - .5, z - .5)
    const rise = railHeight(this.line, bx - .5, bz - .5) - railHeight(this.line, ax - .5, az - .5)
    return { position: [x, y, z], yaw: Math.atan2(ax - bx, az - bz),
      pitch: rise === 0 ? undefined : Math.atan2(rise, Math.hypot(bx - ax, bz - az)),
      stop: atStation ? visit.id : undefined, returning: visit.returning }
  }

  /** Describe the current leg in travel order, skipping the repeated stop on turnarounds. */
  journey(car: number, time: number, limit = 3): { previous: number; atStation: boolean; upcoming: number[] } {
    if (this.reverse && car >= this.primaryCars) return this.reverse.journey(car - this.primaryCars, time, limit)
    return this.cycle.journey(time + this.shift(car), limit)
  }

  arrival(car: number, stop: number, time: number): number {
    if (this.reverse && car >= this.primaryCars) return this.reverse.arrival(car - this.primaryCars, stop, time)
    return this.cycle.arrival(stop, time, this.shift(car))
  }

  private shift(car: number) { return car * this.period / this.primaryCars + this.line.id * 7 }

  private point(distance: number) {
    const { index, distance: d, x, y } = this.path.at(distance, true)
    const before = this.corners[index], after = this.corners[index + 1]
    if (before && d - this.path.offsets[index] < before.radius) return this.corner(before, index, d)
    if (after && this.path.offsets[index + 1] - d < after.radius) return this.corner(after, index + 1, d)
    return [x + .5, y + .5]
  }

  /** Round each corner inside its tunnel without shifting the waiting points on straight platforms. */
  private corner(turn: RailTurn, i: number, distance: number) {
    return pointOnTurn(turn, (distance - this.path.offsets[i] + turn.radius) / (2 * turn.radius))
  }
}

const timetables = new WeakMap<MetroLine, MetroTimetable>()
export function metroTimetable(line: MetroLine) {
  let timetable = timetables.get(line)
  if (!timetable) timetables.set(line, timetable = new MetroTimetable(line))
  return timetable
}

export function metroSeat(frame: MetroFrame, { seat }: MetroRide): Vec3 {
  const [x, y, z] = frame.position
  const across = (seat % 2 - .5) * .84, along = (Math.floor(seat / 2) - 1) * 1.35
  const sin = Math.sin(frame.yaw), cos = Math.cos(frame.yaw)
  return [x + cos * across - sin * along, y + 1, z - sin * across - cos * along]
}
