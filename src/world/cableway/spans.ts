import { chunkOf, HEIGHT, type Vec3 } from '../grid'
import { CABLEWAY_ROPE_HEIGHT, cablePoint, type CablewayRoute } from './route'
import { CABLEWAY_MAST_OFFSET, CABLEWAY_RETURN_OFFSET, CABLEWAY_STRANDS } from './rope-loop'
import { horizontal, type CablewaySurvey } from './survey'

const maxChordGrade = 1.22
const maxTowerHeight = 48

type CableCoordinates = (along: number, across: number, height: number) => Vec3

/** Measure terrain, buildings and train headroom along both proposed cabin lanes. */
function heightProfile(survey: CablewaySurvey, { valley, mountain }: CablewayRoute, at: CableCoordinates, clearance: (u: number) => number) {
  const length = horizontal(valley, mountain)
  const margin = 3 - CABLEWAY_RETURN_OFFSET
  const obstacles = survey.structures.filter(p => p.minX <= Math.max(valley[0], mountain[0]) + margin &&
    p.maxX >= Math.min(valley[0], mountain[0]) - margin && p.minZ <= Math.max(valley[2], mountain[2]) + margin &&
    p.maxZ >= Math.min(valley[2], mountain[2]) - margin)
  const samples: { u: number; floor: number }[] = []
  for (let u = 4.5; u < length - 4.4; u += .85) {
    let floor = clearance(u) - (u < 9 || length - u < 9 ? 2 : 0)
    for (const across of CABLEWAY_STRANDS) {
      const [x, , z] = at(u, across, 0)
      if (survey.terrain.metro?.reservesSurfaceTree(Math.floor(x), Math.floor(z), 2)) {
        const y = survey.terrain.metro.topY(chunkOf(x), chunkOf(z))
        floor = Math.max(floor, y + CABLEWAY_ROPE_HEIGHT + 3)
      }
      for (const p of obstacles) {
        if (x + 2 >= p.minX && x - 2 <= p.maxX && z + 2 >= p.minZ && z - 2 <= p.maxZ) floor = Math.max(floor, p.topY + CABLEWAY_ROPE_HEIGHT + 3)
      }
    }
    samples.push({ u, floor })
  }
  return samples
}

/** Raise low anchors toward both adjacent shoulders without moving either station. */
function smoothProfile(nodes: Vec3[], footing: (point: Vec3) => number) {
  for (const order of [nodes, [...nodes].reverse()]) {
    for (let i = 1; i < order.length; i++) {
      const current = order[i], previous = order[i - 1]
      const minimum = previous[1] - maxChordGrade * horizontal(current, previous)
      if (current[1] >= minimum - 1e-8) continue
      if (i === order.length - 1 || minimum - footing(current) > maxTowerHeight) return false
      current[1] = minimum
    }
  }
  return true
}

/** Fit both rope strands over the full cabin envelopes and put towers on clear, dry footings. */
export function runningRopes(survey: CablewaySurvey, route: CablewayRoute) {
  const { valley, mountain } = route, length = horizontal(valley, mountain)
  const dx = (mountain[0] - valley[0]) / length, dz = (mountain[2] - valley[2]) / length
  const at = (u: number, v: number, h: number): Vec3 => [valley[0] + dx * u + dz * v, h, valley[2] + dz * u - dx * v]
  const clearance = (u: number) => {
    let high = -Infinity
    for (const across of CABLEWAY_STRANDS) {
      const [x, , z] = at(u, across, 0)
      for (let px = Math.floor(x - 1.65); px <= Math.floor(x + 1.65); px++) {
        for (let pz = Math.floor(z - 1.65); pz <= Math.floor(z + 1.65); pz++) high = Math.max(high, survey.obstacle(px, pz))
      }
    }
    return high + CABLEWAY_ROPE_HEIGHT + 3
  }
  const reachable = (u: number) => CABLEWAY_ROPE_HEIGHT + Math.min(valley[1] + maxChordGrade * u,
    mountain[1] + maxChordGrade * (length - u))
  for (let u = 10; u < length - 9; u += 14) {
    if (clearance(u) > reachable(u)) return false
  }
  const anchor = ([x, y, z]: Vec3): Vec3 => [x, y + CABLEWAY_ROPE_HEIGHT, z]
  const towers = new Map<number, Vec3>([[0, anchor(valley)], [length, anchor(mountain)]])
  const addTower = (u: number, height: number) => {
    const [x, , z] = at(u, CABLEWAY_MAST_OFFSET, 0), base = survey.ground(x, z)
    if (u < 8 || length - u < 8 || base <= survey.terrain.waterlineAt(x, z) || !survey.clearSite(Math.floor(x), Math.floor(z), 2)) return false
    const straight = valley[1] + CABLEWAY_ROPE_HEIGHT + (mountain[1] - valley[1]) * u / length
    const headroom = reachable(u)
    const y = Math.min(headroom, Math.max(height, clearance(u) + 6, base + 9, straight - 18))
    if (y < clearance(u)) return false
    if (y >= HEIGHT - 4 || y - base > maxTowerHeight || [...towers.keys()].some(s => Math.abs(u - s) < 6)) return false
    towers.set(u, at(u, 0, y))
    return true
  }
  const spans = Math.ceil(length / 85)
  for (let i = 1; i < spans; i++) {
    const wanted = length * i / spans
    for (const shift of [0, -6, 6, -12, 12]) {
      const u = Math.round(wanted + shift)
      if (addTower(u, clearance(u) + 7)) break
    }
  }
  const footing = ([x, , z]: Vec3) => survey.ground(x + dz * CABLEWAY_MAST_OFFSET, z - dx * CABLEWAY_MAST_OFFSET)
  let samples: ReturnType<typeof heightProfile> | undefined
  for (let attempt = 0; attempt < 8; attempt++) {
    route.nodes = [...towers].sort(([a], [b]) => a - b).map(([, p]) => p)
    if (!smoothProfile(route.nodes, footing)) return false
    let short = 0, u = 0, required = 0
    samples ??= heightProfile(survey, route, at, clearance)
    for (const sample of samples) {
      const missing = sample.floor - cablePoint(route, sample.u / length)[1]
      if (missing > short) {
        short = missing
        u = sample.u
        required = sample.floor
      }
    }
    if (short < .05) return route.nodes.every((p, i) => !i || horizontal(p, route.nodes[i - 1]) <= 760)
    const near = [...towers.keys()].filter(s => s !== 0 && s !== length).sort((a, b) => Math.abs(a - u) - Math.abs(b - u))[0]
    if (near !== undefined && Math.abs(near - u) < 7) {
      const tower = towers.get(near)!, [x, , z] = at(near, CABLEWAY_MAST_OFFSET, 0)
      const headroom = reachable(near)
      if (tower[1] >= headroom - .01) return false
      tower[1] = Math.min(headroom, tower[1] + Math.ceil(short + 1))
      if (tower[1] - survey.ground(x, z) > maxTowerHeight || tower[1] >= HEIGHT - 4) return false
    } else {
      const candidate = Math.max(9, Math.min(length - 9, u))
      if (!addTower(candidate, required + 8)) return false
    }
  }
  return false
}
