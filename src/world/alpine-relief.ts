import { HEIGHT } from './grid'
import { rockTerraces, smoothRelief } from './island-relief'
import type { IslandShape } from './island-shape'
import { hashAt, noise } from './noise'

export const ALPINE_TERRAIN_LIMIT = HEIGHT - 64

const massifs = [
  { shape: 'ridge', height: 1.05, width: .85, cliff: .89, slope: 1.18 },
  { shape: 'cirque', height: .97, width: 1.11, cliff: .87, slope: 1.38 },
  { shape: 'summits', height: .9, width: 1.27, cliff: .65, slope: .94 },
  { shape: 'needles', height: 1.12, width: .73, cliff: 1, slope: 1.48 },
] as const
type Massif = typeof massifs[number]
type Point = [number, number]
interface Peak { point: Point; along: Point; radius: number; flank: number; height: number; phase: number; step: number }

/** Keep tall features inland, including on narrow or ring-shaped islands. */
function peakSite(outline: IslandShape, desired: Point) {
  let best = desired
  let score = -Infinity
  for (const distance of [0, 10, 20, 33]) {
    const offset = distance * Math.sqrt(outline.scale)
    for (let i = 0; i < (distance ? 8 : 1); i++) {
      const angle = i * Math.PI / 4
      const point: Point = [desired[0] + Math.cos(angle) * offset, desired[1] + Math.sin(angle) * offset]
      const inland = outline.inlandDistance(...point)
      if (Math.hypot(...point) < 26) continue
      const rating = Math.min(37, inland) - distance * .15
      if (rating > score) {
        best = point
        score = rating
      }
    }
  }
  return best
}

export class AlpineRelief {
  readonly landmark: Point
  readonly snowline: number
  readonly treeline: number
  private readonly kind: Massif
  private readonly peaks: Peak[]
  private readonly ridge?: Peak
  private readonly clearing: number

  constructor(private readonly seed: number, outline: IslandShape, primary: Point) {
    const choice = (slot: number) => hashAt(slot, 977, 0, seed)
    this.kind = massifs[Math.floor(choice(0) * massifs.length)]
    const rise = (151 + (outline.scale - 1) * 96) * this.kind.height * (.75 + .25 * choice(1))
    const stretch = Math.sqrt(outline.scale)
    this.landmark = peakSite(outline, primary)
    this.snowline = 83 + rise * .24
    this.treeline = 59 + rise * .13
    this.clearing = Math.max(30, Math.min(92, Math.hypot(...this.landmark) * .45))
    const positions: Point[] = [this.landmark]
    const rotation = choice(2) * Math.PI * 2
    for (let i = 0; i < (outline.scale >= 3 ? 6 : 4); i++) {
      const angle = rotation + i * Math.PI / 3 + choice(i + 3) * .46
      const reach = .39 + choice(i + 11) * .41
      const point = peakSite(outline, outline.point(Math.cos(angle) * reach, Math.sin(angle) * reach))
      if (positions.every(other => Math.hypot(point[0] - other[0], point[1] - other[1]) > 22 * stretch)) positions.push(point)
    }
    this.peaks = positions.map((point, i) => {
      const distance = Math.hypot(...point) || 1
      const height = rise * (i === 0 ? 1 : .38 + choice(i + 32) * .49)
      const radius = (46 + choice(i + 44) * 23) * stretch * this.kind.width
      return { point, along: [point[0] / distance, point[1] / distance], height, radius,
        flank: Math.max(radius * 1.58, height * .89), phase: choice(i + 57) * Math.PI * 2,
        step: 9 + choice(i + 69) * 7 + height * .016 }
    })
    if (this.kind.shape === 'ridge') {
      const [first, ...others] = this.peaks
      this.ridge = others.find(peak => Math.hypot(peak.point[0] - first.point[0], peak.point[1] - first.point[1]) < first.flank)
    }
  }

  height(x: number, z: number, base: number, coast: number) {
    const fromStart = Math.hypot(x, z)
    if (coast <= 11 || fromStart <= 14) return base
    let relief = this.saddle(x, z)
    for (const { point, along: [ax, az], height, radius, flank, phase, step } of this.peaks) {
      const dx = x - point[0], dz = z - point[1]
      const length = dx * ax + dz * az, across = dz * ax - dx * az
      const reach = length < 0 ? flank : radius
      const distance = Math.hypot(length / reach, across / radius)
      if (distance >= 1.12) continue
      const angle = Math.atan2(across, length)
      const exposed = smoothRelief(-.56, .05, length / radius)
      const folds = Math.sin(angle * 4 + phase) * .12 + Math.sin(angle * 7 - phase) * .045
      const radial = distance * (1 + folds * exposed)
      let rock = height * Math.max(0, 1 - radial) ** this.kind.slope
      if (this.kind.shape === 'cirque') {
        const bowl = Math.hypot((length - radius * .15) / radius, (across - radius * .18) / (radius * .8))
        rock -= height * .23 * (1 - smoothRelief(.08, .47, bowl)) * smoothRelief(.08, .45, radial)
      }
      const cliff = exposed * smoothRelief(.18, .38, radial) * (1 - smoothRelief(.80, 1, radial)) * this.kind.cliff
      rock += (rockTerraces(rock, step) - rock) * cliff
      relief = Math.max(relief, rock)
    }
    const scree = (noise(x / 13, z / 13, this.seed + 946) - .5) * 11 * smoothRelief(12, 83, relief)
    const clearing = smoothRelief(14, this.clearing, fromStart)
    const shore = smoothRelief(11, 27, coast)
    return Math.min(ALPINE_TERRAIN_LIMIT, base + (relief + scree) * clearing * shore)
  }

  glacier(x: number, z: number, height: number) {
    if (this.kind.shape !== 'cirque' || height < this.snowline - 10 || height > this.snowline + this.peaks[0].height * .17) return false
    return noise(x / 46, z / 53, this.seed + 985) > .63
  }

  /** Connect one pair of summits with a lower saddle and room to follow its crest. */
  private saddle(x: number, z: number) {
    if (!this.ridge) return 0
    const crest = this.peaks[0], other = this.ridge
    const dx = other.point[0] - crest.point[0], dz = other.point[1] - crest.point[1]
    const u = x - crest.point[0], v = z - crest.point[1]
    const progress = (u * dx + v * dz) / (dx ** 2 + dz ** 2)
    if (progress <= 0 || progress >= 1) return 0
    const distance = Math.hypot(u - dx * progress, v - dz * progress)
    const width = (crest.radius + other.radius) * .33
    const height = crest.height + (other.height - crest.height) * progress
    return height * (.80 - Math.sin(progress * Math.PI) * .18) * (1 - smoothRelief(.02, 1, distance / width))
  }
}
