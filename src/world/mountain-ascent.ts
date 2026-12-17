import type { IslandShape } from 'slop3.js/terrain/islands'
import { smoothRelief } from 'slop3.js/terrain/relief'
import type { MountainPoint } from 'slop3.js/terrain/ridge'
import { hashAt } from './noise'
import { WATERLINE } from './ocean'

type Height = (x: number, z: number) => number
const CELL = 128
const CORE = 4
const MAX_GRADE = 1.26
const MIN_SUMMIT = WATERLINE + 80
const SEGMENTS = 8
const LOW_RELIEF_LIMIT = WATERLINE + 110

export interface MountainAscent {
  readonly points: readonly MountainPoint[]
  readonly foot: number
  readonly summit: number
  readonly width: number
}

interface Segment {
  ascent: MountainAscent
  x: number
  z: number
  dx: number
  dz: number
  inverseLength: number
  index: number
}

const grade = (t: number) => t + .10 * Math.sin(t * Math.PI) / Math.PI
const key = (x: number, z: number) => x + z * 65_536
const heightAt = (foot: number, summit: number, t: number) => foot + (summit - foot) * grade(t)

function projection(segment: Segment, x: number, z: number) {
  return Math.max(0, Math.min(1, ((x - segment.x) * segment.dx + (z - segment.z) * segment.dz) * segment.inverseLength))
}

function distance(segment: Segment, x: number, z: number, t: number) {
  return Math.hypot(x - segment.x - segment.dx * t, z - segment.z - segment.dz * t)
}

/** Blend a broad uphill shoulder into each reachable summit while leaving its other faces intact. */
export class MountainAscents {
  readonly routes: MountainAscent[] = []
  private readonly cells = new Map<number, Segment[]>()

  constructor(seed: number, outline: IslandShape, summits: readonly MountainPoint[], ground: Height,
    private readonly taperSummits = false) {
    for (const [index, point] of summits.entries()) {
      const summit = ground(...point)
      if (summit < MIN_SUMMIT) continue
      const phase = hashAt(index, 1751, 0, seed) * Math.PI * 2
      const bend = (hashAt(index, 1752, 0, seed) - .5) * .24
      const route = this.find(point, summit, phase, bend, outline, ground)
      if (!route) continue
      this.routes.push(route)
      this.index(route)
    }
  }

  private find(peak: MountainPoint, summit: number, phase: number, bend: number, outline: IslandShape, ground: Height) {
    let best: MountainAscent | undefined
    let bestScore = Infinity
    for (const factor of [1.75, 1.35, 1.05, .82, .62, .49, .37, .30]) {
      const run = Math.max(42, (summit - WATERLINE - 17) * factor)
      const width = Math.min(260, Math.max(16, run * .26))
      for (let direction = 0; direction < 24; direction++) {
        const angle = phase + direction * Math.PI / 12
        const dx = Math.cos(angle) * run, dz = Math.sin(angle) * run
        const foot = ground(peak[0] + dx, peak[1] + dz)
        const gain = summit - foot
        if (foot < WATERLINE + 5 || gain < Math.min(95, (summit - WATERLINE) * .58) || gain / run > MAX_GRADE) continue
        const points: MountainPoint[] = []
        let error = 0
        for (let step = 0; step <= SEGMENTS; step++) {
          const t = step / SEGMENTS
          const arc = bend * Math.sin(t * Math.PI)
          const x = peak[0] + dx * t - dz * arc, z = peak[1] + dz * t + dx * arc
          const natural = ground(x, z)
          if (natural < WATERLINE + 5 || !this.clear(x, z, outline)) break
          points.push([x, z])
          error += Math.abs(natural - heightAt(foot, summit, 1 - t))
        }
        if (points.length !== SEGMENTS + 1) continue
        const score = error / (SEGMENTS + 1) + (foot - WATERLINE) * .26 + Math.abs(gain / run - .72) * 20
        if (score >= bestScore || !this.clearBetween(points, outline)) continue
        best = { points: points.reverse(), foot, summit, width }
        bestScore = score
      }
    }
    return best
  }

  private clear(x: number, z: number, outline: IslandShape) {
    return outline.inlandDistance(x, z) >= 10 && Math.hypot(x, z) >= 27 &&
      !(Math.abs(x) < 20 && z >= 20) && !this.reserves(x, z, CORE + 3)
  }

  /** Validate the actual polyline between the coarse terrain probes. */
  private clearBetween(points: readonly MountainPoint[], outline: IslandShape) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1], [nextX, nextZ] = points[i]
      const dx = nextX - x, dz = nextZ - z
      const steps = Math.ceil(Math.hypot(dx, dz) / 4)
      for (let step = 1; step < steps; step++) {
        if (!this.clear(x + dx * step / steps, z + dz * step / steps, outline)) return false
      }
    }
    return true
  }

  /** Give the narrow ridge crest a gentle grade and feather its shoulders into the surrounding slopes. */
  height(x: number, z: number, natural: number) {
    if (!this.routes.length && natural > MIN_SUMMIT - 10) {
      const shoulder = MIN_SUMMIT - 10
      return shoulder + (LOW_RELIEF_LIMIT - shoulder) * (1 - Math.exp(-(natural - shoulder) / (LOW_RELIEF_LIMIT - shoulder)))
    }
    const segments = this.cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)))
    if (!segments) return natural
    let closest = Infinity, center = natural, sum = 0, weight = 0, strongest = 0
    for (const segment of segments) {
      const t = projection(segment, x, z)
      const offset = distance(segment, x, z, t)
      const { foot, summit, width: shoulder } = segment.ascent
      const progress = (segment.index + t) / SEGMENTS
      const taper = this.taperSummits ? .7 * smoothRelief(165, 250, summit) * smoothRelief(.62, 1, progress) : 0
      const width = Math.max(12, shoulder * (1 - taper))
      if (offset >= width) continue
      const target = heightAt(foot, summit, progress)
      if (offset < closest) {
        closest = offset
        center = target
      }
      if (offset <= CORE) continue
      const blend = 1 - smoothRelief(CORE, width, offset)
      const emphasis = blend ** 2 / Math.max(1, offset * offset)
      sum += target * emphasis
      weight += emphasis
      strongest = Math.max(strongest, blend)
    }
    if (closest <= CORE) return center
    if (!weight) return natural
    const target = center + (sum / weight - center) * smoothRelief(CORE, CORE + 8, closest)
    return natural + (target - natural) * strongest
  }

  reserves(x: number, z: number, reach = 0) {
    const radius = CORE + reach
    for (let row = Math.floor((z - radius) / CELL); row <= Math.floor((z + radius) / CELL); row++) {
      for (let col = Math.floor((x - radius) / CELL); col <= Math.floor((x + radius) / CELL); col++) {
        if (this.cells.get(key(col, row))?.some(segment => distance(segment, x, z, projection(segment, x, z)) <= radius)) return true
      }
    }
    return false
  }

  private index(ascent: MountainAscent) {
    for (let index = 0; index < SEGMENTS; index++) {
      const [x, z] = ascent.points[index], [endX, endZ] = ascent.points[index + 1]
      const dx = endX - x, dz = endZ - z
      const segment = { ascent, x, z, dx, dz, inverseLength: 1 / (dx * dx + dz * dz), index }
      for (let row = Math.floor((Math.min(z, endZ) - ascent.width) / CELL); row <= Math.floor((Math.max(z, endZ) + ascent.width) / CELL); row++) {
        for (let col = Math.floor((Math.min(x, endX) - ascent.width) / CELL); col <= Math.floor((Math.max(x, endX) + ascent.width) / CELL); col++) {
          const id = key(col, row)
          const cell = this.cells.get(id)
          if (cell) cell.push(segment)
          else this.cells.set(id, [segment])
        }
      }
    }
  }
}
