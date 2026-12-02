import type { Vec3 } from '../world/grid'
import { hashAt } from '../world/noise'
import type { UnicornPasture } from '../world/unicorn-habitats'

export interface UnicornPose {
  position: Vec3
  yaw: number
  walk: number
  /** Continuous gait blend: 0 is four-beat walk, 1 is diagonal trot, 2 is three-beat canter. */
  gait: number
  graze: number
  /** Head rotation toward a visitor, relative to the body. */
  lookYaw: number
  /** Leg cycle in radians, tied to the distance covered. */
  stride: number
}

export type GrazingPlace = Pick<UnicornPasture, 'from' | 'to' | 'seed' | 'bounds'>

const TURN_SECONDS = 2
const TAU = 2 * Math.PI
const heading = (a: Vec3, b: Vec3) => Math.atan2(a[0] - b[0], a[2] - b[2])
const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2])
export const angleDifference = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

function ease(value: number) {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}

export function grazingBounds({ from, to, bounds }: GrazingPlace) {
  return bounds ?? {
    minX: Math.min(from[0], to[0]), maxX: Math.max(from[0], to[0]),
    minZ: Math.min(from[2], to[2]), maxZ: Math.max(from[2], to[2]),
  }
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** Blend positions and animation channels, following the shortest turn between the two headings and leg phases. */
export function blendUnicornPose(a: UnicornPose, b: UnicornPose, t: number): UnicornPose {
  return {
    position: [mix(a.position[0], b.position[0], t), mix(a.position[1], b.position[1], t), mix(a.position[2], b.position[2], t)],
    yaw: a.yaw + angleDifference(a.yaw, b.yaw) * t,
    stride: a.stride + angleDifference(a.stride, b.stride) * t,
    walk: mix(a.walk, b.walk, t), gait: mix(a.gait, b.gait, t),
    graze: mix(a.graze, b.graze, t), lookYaw: mix(a.lookYaw, b.lookYaw, t),
  }
}

/** Add a long diagonal excursion where the pasture has room for a trot. */
function route(pasture: GrazingPlace) {
  const { from, to, seed } = pasture
  const { minX, maxX, minZ, maxZ } = grazingBounds(pasture)
  const points = [from, to]
  const acrossX = .08 + .18 * hashAt(5, 0, 0, seed)
  const acrossZ = .08 + .18 * hashAt(6, 0, 0, seed)
  const west = minX + (maxX - minX) * acrossX, east = maxX - (maxX - minX) * acrossX
  const north = minZ + (maxZ - minZ) * acrossZ, south = maxZ - (maxZ - minZ) * acrossZ
  const reverse = hashAt(7, 0, 0, seed) < .5
  const a: Vec3 = [west, from[1], reverse ? north : south]
  const b: Vec3 = [east, from[1], reverse ? south : north]
  if (maxX - minX > Math.abs(to[0] - from[0]) || maxZ - minZ > Math.abs(to[2] - from[2])) {
    // Visit the far corner first if the other is already beside the second grazing spot.
    if (Math.min(distance(to, a), distance(b, from)) > Math.min(distance(to, b), distance(a, from))) points.push(a, b)
    else points.push(b, a)
  }
  const lengths = points.map((start, i) => distance(start, points[(i + 1) % points.length]))
  const trotLeg = points.length === 2 ? 1 : lengths.indexOf(Math.max(...lengths))
  const pace = 1 + .25 * hashAt(1, 0, 0, seed)
  const stops = points.map((start, i) => {
    const end = points[(i + 1) % points.length]
    const length = lengths[i]
    const grazes = i % 2 === 0
    const dwell = grazes ? 8 + 5 * hashAt(2, i, 0, seed) : 5 + 4 * hashAt(3, i, 0, seed)
    const trots = i === trotLeg
    const canCanter = trots && length >= 6.5 && Math.min(maxX - minX, maxZ - minZ) >= 2
    return { start, end, length, grazes, dwell, trots, canCanter, travel: length / (trots ? 2.45 : pace),
      incoming: heading(points[(i + points.length - 1) % points.length], start), yaw: heading(start, end) }
  })
  const period = stops.reduce((sum, s) => sum + s.dwell + s.travel, 0)
  return { stops, period, offset: period * hashAt(4, 0, 0, seed) }
}

const routes = new WeakMap<GrazingPlace, ReturnType<typeof route>>()

/** Reconstruct the free-roaming animal at any island time, including on joining an existing island. */
export function unicornPose(pasture: GrazingPlace, timeSeconds: number): UnicornPose {
  let tour = routes.get(pasture)
  if (!tour) {
    tour = route(pasture)
    routes.set(pasture, tour)
  }
  const { period, stops } = tour
  const clock = timeSeconds + tour.offset
  const lap = Math.floor(clock / period)
  let elapsed = ((clock % period) + period) % period
  let stop = stops[0]
  for (const candidate of stops) {
    stop = candidate
    if (elapsed < stop.dwell + stop.travel) break
    elapsed -= stop.dwell + stop.travel
  }
  const { start, end, dwell, yaw } = stop
  if (elapsed < dwell) {
    const turn = ease((elapsed - dwell + TURN_SECONDS) / TURN_SECONDS)
    const graze = stop.grazes ? ease(elapsed - .4) * ease(dwell - TURN_SECONDS - elapsed) : 0
    return { position: [...start], yaw: stop.incoming + angleDifference(stop.incoming, yaw) * turn,
      walk: .28 * Math.sin(Math.PI * turn), graze, lookYaw: 0, gait: 0, stride: TAU * turn }
  }
  // Every third tour, canter across a long clearing and spend the saved time standing at the far end.
  const canter = stop.canCanter && (lap % 3 + 3) % 3 === 2
  const travel = canter ? stop.length / 3.65 : stop.travel
  const t = Math.min(1, (elapsed - dwell) / travel), progress = ease(t)
  const walk = 4 * t * (1 - t)
  return {
    position: [start[0] + (end[0] - start[0]) * progress, start[1], start[2] + (end[2] - start[2]) * progress],
    yaw, walk, gait: canter ? 2 * walk : stop.trots ? walk : 0, graze: 0, lookYaw: 0,
    stride: TAU * stop.length * progress / (canter ? 2.9 : stop.trots ? 2.25 : 1.65),
  }
}
