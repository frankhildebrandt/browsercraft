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
interface Visit { id: number; phase: number; offset: number; length: number; travel: number; ramp: number; speed: number; acceleration: number; returning?: true }
const wrap = (value: number, limit: number) => ((value % limit) + limit) % limit

/** Position and door state are pure functions of the island clock. */
export class MetroTimetable {
  readonly period: number
  readonly cars: number
  private readonly distances: number[] = [0]
  private readonly visits: Visit[]
  private readonly corners: (RailTurn | undefined)[]
  private readonly primaryCars: number
  private readonly reverse?: MetroTimetable

  constructor(readonly line: MetroLine) {
    const { track, stops } = line
    for (let i = 1; i < track.length; i++) {
      this.distances.push(this.distances[i - 1] + Math.hypot(track[i][0] - track[i - 1][0], track[i][1] - track[i - 1][1]))
    }
    this.corners = track.map((_, i) => railTurn(track, i, metroTurnRadius(line.threeWagons)))
    const total = this.distances.at(-1)!
    let phase = 0
    this.visits = stops.map(({ id, point, returning }, i) => {
      const offset = this.distances[point], length = (this.distances[stops[i + 1]?.point] ?? total) - offset
      // On short legs use a gentler triangular speed profile. The run takes at least eight seconds.
      const acceleration = Math.min(ACCELERATION, 4 * length / MIN_RIDE_SECONDS ** 2)
      const speed = Math.min(MAX_SPEED, Math.sqrt(length * acceleration))
      const ramp = speed / acceleration
      const travel = length / speed + ramp
      const visit = { id, offset, length, phase, ramp, travel, speed, acceleration, returning }
      phase += DWELL + travel
      return visit
    })
    this.period = phase
    this.primaryCars = Math.max(1, Math.ceil(this.period / HEADWAY))
    if (line.reverse) this.reverse = new MetroTimetable({ ...line, ...line.reverse, reverse: undefined })
    this.cars = this.primaryCars + (this.reverse?.cars ?? 0)
  }

  frame(car: number, time: number, wagon = 0): MetroFrame {
    if (this.reverse && car >= this.primaryCars) return this.reverse.frame(car - this.primaryCars, time, wagon)
    const phase = wrap(time + this.shift(car), this.period)
    const next = this.visits.findIndex(entry => entry.phase > phase)
    const visit = this.visits[next === -1 ? this.visits.length - 1 : next - 1]
    const t = phase - visit.phase - DWELL
    const { speed, ramp, length, travel, acceleration } = visit
    let distance = visit.offset
    if (t > 0) {
      if (t < ramp) distance += acceleration * t ** 2 / 2
      else if (t > travel - ramp) distance += length - acceleration * (travel - t) ** 2 / 2
      else distance += speed * (t - ramp / 2)
    }
    distance += wagon * metroWagonGap(this.line.style)
    const [x, z] = this.point(distance)
    const [ax, az] = this.point(distance - .9), [bx, bz] = this.point(distance + .9)
    const y = railHeight(this.line, x - .5, z - .5)
    const rise = railHeight(this.line, bx - .5, bz - .5) - railHeight(this.line, ax - .5, az - .5)
    return { position: [x, y, z], yaw: Math.atan2(ax - bx, az - bz),
      pitch: rise === 0 ? undefined : Math.atan2(rise, Math.hypot(bx - ax, bz - az)),
      stop: t < 0 ? visit.id : undefined, returning: visit.returning }
  }

  /** Describe the current leg in travel order, skipping the repeated stop on turnarounds. */
  journey(car: number, time: number, limit = 3): { previous: number; atStation: boolean; upcoming: number[] } {
    if (this.reverse && car >= this.primaryCars) return this.reverse.journey(car - this.primaryCars, time, limit)
    const phase = wrap(time + this.shift(car), this.period)
    const after = this.visits.findIndex(visit => visit.phase > phase)
    const index = (after < 0 ? this.visits.length : after) - 1
    const current = this.visits[index]
    const upcoming: number[] = []
    let last = current.id
    for (let i = 1; i < this.visits.length && upcoming.length < limit; i++) {
      const id = this.visits[(index + i) % this.visits.length].id
      if (id !== last) upcoming.push(id)
      last = id
    }
    return { previous: current.id, atStation: phase - current.phase < DWELL, upcoming }
  }

  arrival(car: number, stop: number, time: number): number {
    if (this.reverse && car >= this.primaryCars) return this.reverse.arrival(car - this.primaryCars, stop, time)
    return time + Math.min(...this.visits.filter(visit => visit.id === stop)
      .map(visit => wrap(visit.phase - time - this.shift(car), this.period)))
  }

  private shift(car: number) { return car * this.period / this.primaryCars + this.line.id * 7 }

  private point(distance: number) {
    const d = wrap(distance, this.distances.at(-1)!)
    const i = this.distances.findIndex(offset => offset > d)
    const before = this.corners[i - 1], after = this.corners[i]
    if (before && d - this.distances[i - 1] < before.radius) return this.corner(before, i - 1, d)
    if (after && this.distances[i] - d < after.radius) return this.corner(after, i, d)
    const a = this.line.track[i - 1], b = this.line.track[i]
    const t = (d - this.distances[i - 1]) / (this.distances[i] - this.distances[i - 1])
    return [a[0] + (b[0] - a[0]) * t + .5, a[1] + (b[1] - a[1]) * t + .5]
  }

  /** Round each corner inside its tunnel without shifting the waiting points on straight platforms. */
  private corner(turn: RailTurn, i: number, distance: number) {
    return pointOnTurn(turn, (distance - this.distances[i] + turn.radius) / (2 * turn.radius))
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
