import { AlpineHorn } from './alpine-horn'
import { alpinePeakShape, alpineRanges } from './alpine-ranges'
import type { AlpineRange } from './alpine-ranges'
import { HEIGHT } from './grid'
import { rockTerraces, smoothRelief } from 'slop3.js/terrain/relief'
import type { IslandShape } from 'slop3.js/terrain/islands'
import { hashAt, noise } from './noise'
import { mountainSpine } from 'slop3.js/terrain/ridge'
import type { MountainPoint as Point } from 'slop3.js/terrain/ridge'
import { mountainSpurs } from './mountain-spurs'

export const ALPINE_TERRAIN_LIMIT = HEIGHT - 64

const massifs = [
  { shape: 'ridge', height: 1.05, width: .85, cliff: .89, slope: 1.18 },
  { shape: 'cirque', height: .97, width: 1.11, cliff: .87, slope: 1.38 },
  { shape: 'summits', height: .9, width: 1.27, cliff: .65, slope: .94 },
  { shape: 'needles', height: 1.12, width: .73, cliff: 1, slope: 1.48 },
] as const
type Massif = typeof massifs[number]
interface Peak { point: Point; along: Point; radius: number; flank: number; height: number; phase: number; step: number; horn?: AlpineHorn }
interface Crest { point: Point; dx: number; dz: number; inverseLength: number; height: number; end: number; width: number }
interface ReliefCell { ridge: Crest[]; peaks: Peak[] }

function crests(path: Point[], heights: number[], width: number): Crest[] {
  return path.slice(0, -1).map((point, i) => {
    const dx = path[i + 1][0] - point[0], dz = path[i + 1][1] - point[1]
    return { point, dx, dz, inverseLength: 1 / (dx ** 2 + dz ** 2), height: heights[i], end: heights[i + 1], width }
  })
}

/** Orient stratified ridges along the local spine and put the escarpment on the outer side. */
function crestNormal(path: readonly Point[], index: number, outward: Point): Point {
  const [x, z] = path[Math.max(0, index - 1)]
  const [nextX, nextZ] = path[Math.min(path.length - 1, index + 1)]
  const dx = nextX - x, dz = nextZ - z
  const length = Math.hypot(dx, dz)
  if (!length) return outward
  const side = (outward[0] * dz - outward[1] * dx) >= 0 ? 1 : -1
  return [side * dz / length, -side * dx / length]
}

/** Keep tall features inland, including on narrow or ring-shaped islands. */
export function peakSite(outline: IslandShape, desired: Point) {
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
  readonly grassline: number
  readonly summits: readonly Point[]
  private readonly kind: Massif
  private readonly peaks: Peak[]
  private readonly ridge: Crest[]
  private readonly clearing: number
  private readonly shoreWidth: number
  private readonly coastVariation: number
  private readonly cells: Map<number, ReliefCell>
  private readonly cellSize: number
  private readonly maximumRelief: number
  private readonly valley?: { axis: Point; width: number }
  private hornScale = 1

  constructor(private readonly seed: number, outline: IslandShape, primary: Point, angularSummits: boolean,
    private readonly range?: AlpineRange) {
    const choice = (slot: number) => hashAt(slot, 977, 0, seed)
    this.kind = massifs[Math.floor(choice(0) * massifs.length)]
    const profile = range ? alpineRanges[range] : undefined
    const effectiveScale = (outline.scale + Math.sqrt(outline.width * outline.depth) / 256) / 2
    const regionalRise = 150 + 740 * (1 - Math.exp(-.104 * (effectiveScale - 1)))
    const rise = Math.min(ALPINE_TERRAIN_LIMIT - 68, regionalRise * this.kind.height * (.84 + .18 * choice(1)) * (profile?.height ?? 1))
    const stretch = Math.sqrt(outline.scale)
    const compactSnowline = 12 * (1 - smoothRelief(1, 2.25, outline.scale))
    this.snowline = (profile?.snow === null ? Infinity : angularSummits ? 76 + rise * (profile?.snow ?? .53) : 83 + rise * .24) - compactSnowline
    this.treeline = 59 + rise * .13
    this.grassline = profile ? 52 + rise * profile.grass : this.treeline - 7
    this.clearing = Math.max(24, Math.min(62, 25 * stretch))
    this.shoreWidth = Math.min(360, (22 + 15 * Math.max(0, outline.scale - 2) ** .83) * (range === 'montblanc' ? 1.32 : 1))
    this.coastVariation = 65 * outline.scale ** .58
    const path = mountainSpine(outline, peakSite(outline, primary), this.clearing)
    const main = Math.floor(path.length * (.30 + choice(2) * .4))
    this.landmark = path[main]
    const heights = path.map((_, i) => rise * (i === main ? 1 : .62 + choice(i + 11) * .32))
    const width = this.kind.width * (profile?.width ?? 1)
    const ridgeWidth = (65 + choice(3) * 26) * outline.scale ** .57 * width
    if (range === 'graubuenden') {
      const direction = choice(512) * Math.PI
      this.valley = { axis: [Math.cos(direction), Math.sin(direction)], width: ridgeWidth * .6 }
    }
    this.cellSize = Math.max(128, Math.round(ridgeWidth))
    this.ridge = crests(path, heights, ridgeWidth)
    for (const spur of mountainSpurs(outline, path, ridgeWidth, seed)) {
      const start = heights[spur.index]
      const ridge = spur.path.map((_, i) => start * (1 - .61 * i / (spur.path.length - 1)))
      this.ridge.push(...crests(spur.path, ridge, ridgeWidth * .73))
    }
    const spacing = Math.max(1, Math.ceil(path.length / Math.min(28, 6 + effectiveScale * .8)))
    const positions = [this.landmark, ...path.filter((point, i) => point !== this.landmark && i % spacing === 0)]
    const peaks: Peak[] = positions.map((point, i) => {
      const distance = Math.hypot(...point) || 1
      const index = path.indexOf(point)
      const height = heights[index]
      const radius = (56 + choice(i + 44) * 33) * outline.scale ** .53 * width
      const north = (choice(510) - .5) * .85
      const outward: Point = [point[0] / distance, point[1] / distance]
      const along: Point = range === 'eiger' ? [Math.sin(north), -Math.cos(north)] :
        range === 'saentis' ? crestNormal(path, index, outward) : outward
      return { point, along, height, radius,
        flank: Math.max(radius * 1.58, height * .89), phase: choice(i + 57) * Math.PI * 2,
        step: 9 + choice(i + 69) * 7 + height * .016 }
    })
    for (const [i, island] of outline.islets().entries()) {
      const inland = outline.inlandDistance(...island)
      if (inland < 24 || path.some(([x, z]) => Math.hypot(x - island[0], z - island[1]) < inland * 1.28)) continue
      const length = Math.hypot(...island)
      const height = rise * (.48 + .17 * choice(i + 112))
      const radius = inland * (1.07 + .15 * choice(i + 117))
      peaks.push({ point: island, along: [island[0] / length, island[1] / length], height, radius,
        flank: Math.max(radius * 1.33, height * .93), phase: choice(i + 122) * Math.PI * 2, step: 10 + height * .023 })
    }
    if (angularSummits) this.addHorns(peaks, outline)
    this.peaks = peaks
    this.summits = peaks.map(peak => peak.point)
    // Leave room for the tips even when an entire massif approaches the height ceiling.
    this.maximumRelief = angularSummits ? Math.max(rise, ...peaks.map(peak => peak.height + (peak.horn?.rise ?? 0))) + 6 : 0
    this.cells = this.indexRelief()
  }

  height(x: number, z: number, base: number, coast: number) {
    const fromStart = Math.hypot(x, z)
    if (coast <= 11 || fromStart <= 14) return base
    const cell = this.cells.get(this.key(Math.floor(x / this.cellSize), Math.floor(z / this.cellSize)))
    if (!cell) return base
    let relief = this.saddle(x, z, cell.ridge)
    for (const { point, along: [ax, az], height, radius, flank, phase, step, horn } of cell.peaks) {
      const dx = x - point[0], dz = z - point[1]
      const length = dx * ax + dz * az, across = dz * ax - dx * az
      const frontWidth = this.range === 'eiger' ? .62 : this.range === 'saentis' ? .76 : 1
      const reach = length < 0 ? flank : radius * frontWidth
      const span = this.range === 'saentis' ? radius * 1.45 : this.range === 'eiger' ? radius * 1.25 : radius
      const u = length / reach, v = across / span
      const rounded = Math.hypot(u, v)
      const distance = this.range === 'dreizinnen' ? rounded * .47 + Math.max(Math.abs(u), Math.abs(v)) * .53 : rounded
      if (distance >= 1.12) continue
      const angle = Math.atan2(across, length)
      const exposed = smoothRelief(-.56, .05, length / radius)
      const folds = Math.sin(angle * 4 + phase) * .12 + Math.sin(angle * 7 - phase) * .045
      const radial = distance * (1 + folds * exposed)
      let rock = height * alpinePeakShape(this.range, radial, length >= 0, this.kind.slope)
      if ((!this.range && this.kind.shape === 'cirque') || this.range === 'jura' || this.range === 'graubuenden') {
        const bowl = Math.hypot((length - radius * .15) / radius, (across - radius * .18) / (radius * .8))
        const depth = this.range === 'jura' ? .46 : this.range === 'graubuenden' ? .35 : .23
        rock -= height * depth * (1 - smoothRelief(.08, .47, bowl)) * smoothRelief(.08, .45, radial)
      }
      const terrace = this.range === 'saentis' || this.range === 'jura' ? 1 : this.range === 'montblanc' ? .34 : this.kind.cliff
      const cliff = exposed * smoothRelief(.18, .38, radial) * (1 - smoothRelief(.80, 1, radial)) * terrace
      rock += (rockTerraces(rock, step) - rock) * cliff
      relief = Math.max(relief, rock + (horn?.height(length, across) ?? 0) * this.hornScale)
    }
    if (this.valley) {
      const { axis: [ax, az], width } = this.valley
      const across = x * ax + z * az, along = z * ax - x * az
      const center = width * (.88 + .47 * Math.sin(along / (width * 2.5)))
      relief *= .46 + .54 * smoothRelief(.14, 1.05, Math.abs(across - center) / width)
    }
    const scree = (noise(x / 13, z / 13, this.seed + 946) - .5) * 11 * smoothRelief(12, 83, relief)
    const clearing = smoothRelief(14, this.clearing, fromStart)
    const shoreWidth = coast < this.shoreWidth * 1.55 ? this.shoreWidth * (.83 +
      .72 * smoothRelief(.25, .75, noise(x / this.coastVariation, z / this.coastVariation, this.seed + 999))) : this.shoreWidth
    const shore = smoothRelief(11, shoreWidth, coast)
    const scale = this.maximumRelief ? Math.min(1, (ALPINE_TERRAIN_LIMIT - base) / this.maximumRelief) : 1
    return Math.min(ALPINE_TERRAIN_LIMIT, base + (relief + scree) * clearing * shore * scale)
  }

  glacier(x: number, z: number, height: number) {
    if (this.range) return this.range === 'montblanc' && this.glacierTongue(x, z, height)
    if (this.kind.shape !== 'cirque' || height < this.snowline - 10 || height > this.snowline + this.peaks[0].height * .17) return false
    return noise(x / 46, z / 53, this.seed + 985) > .63
  }

  /** Follow sheltered slopes downhill from the ice cap in linked glacier tongues. */
  private glacierTongue(x: number, z: number, height: number) {
    if (height < this.snowline - 20 || height > this.snowline + 28 + this.peaks[0].height * .08) return false
    const cell = this.cells.get(this.key(Math.floor(x / this.cellSize), Math.floor(z / this.cellSize)))
    return cell?.peaks.some(({ point, along: [ax, az], radius, flank, phase }) => {
      const dx = x - point[0], dz = z - point[1]
      const downhill = -(dx * ax + dz * az) / flank
      if (downhill < .24 || downhill > .82) return false
      const bend = Math.sin(downhill * 5 + phase) * .17
      const bank = .09 + (1 - downhill) * .12
      return Math.abs((dz * ax - dx * az) / radius - bend) < bank
    }) ?? false
  }

  /** Scale the summit extensions down if a narrow island leaves too little room to ascend. */
  moderateHorns() { this.hornScale = .35 }

  /** Feature a high summit where the coastal and starting-area blends leave room for it. */
  private addHorns(peaks: Peak[], outline: IslandShape) {
    const prominence = ({ point, height }: Peak) => {
      const coast = outline.inlandDistance(...point)
      const inland = coast + Math.max(0, coast - 10) * .65
      return height * smoothRelief(11, this.shoreWidth, inland) * smoothRelief(14, this.clearing, Math.hypot(...point))
    }
    const lead = peaks.reduce((best, peak) => prominence(peak) > prominence(best) ? peak : best)
    const frequency = this.range ? alpineRanges[this.range].horns : this.kind.shape === 'needles' ? .73 : this.kind.shape === 'summits' ? .36 : .52
    for (const [i, peak] of peaks.entries()) {
      const featured = peak === lead && (!this.range || this.range === 'matterhorn' || this.range === 'eiger' || this.range === 'graubuenden')
      if (!featured && (hashAt(i, 3112, 0, this.seed) >= frequency || peak === lead && this.range === 'montblanc')) continue
      const character = hashAt(i, 3111, 0, this.seed)
      peak.horn = new AlpineHorn(peak.height, peak.radius, character, hashAt(i, 3113, 0, this.seed) * Math.PI * 2)
    }
  }

  /** Join the whole range with walkable saddles and shared foothills. */
  private saddle(x: number, z: number, ridge: Crest[]) {
    let relief = 0
    for (const { point, dx, dz, inverseLength, height, end, width } of ridge) {
      const u = x - point[0], v = z - point[1]
      const t = Math.max(0, Math.min(1, (u * dx + v * dz) * inverseLength))
      const distance = Math.hypot(u - dx * t, v - dz * t)
      if (distance >= width) continue
      const saddle = (height + (end - height) * t) * (.85 - .16 * Math.sin(t * Math.PI))
      relief = Math.max(relief, saddle * (1 - smoothRelief(.06, 1, distance / width)))
    }
    return relief
  }

  private key(x: number, z: number) { return x + z * 65_536 }

  /** Skip ridge segments and summits whose maximum reach cannot affect this area. */
  private indexRelief() {
    const cells = new Map<number, ReliefCell>()
    const include = (x: number, z: number, dx: number, dz: number, reach: number, append: (cell: ReliefCell) => void) => {
      const cellOf = (value: number) => Math.floor(value / this.cellSize)
      for (let row = cellOf(z + Math.min(0, dz) - reach); row <= cellOf(z + Math.max(0, dz) + reach); row++) {
        for (let col = cellOf(x + Math.min(0, dx) - reach); col <= cellOf(x + Math.max(0, dx) + reach); col++) {
          const key = this.key(col, row)
          let cell = cells.get(key)
          if (!cell) cells.set(key, cell = { ridge: [], peaks: [] })
          append(cell)
        }
      }
    }
    for (const crest of this.ridge) include(...crest.point, crest.dx, crest.dz, crest.width, cell => cell.ridge.push(crest))
    for (const peak of this.peaks) include(...peak.point, 0, 0, Math.max(peak.flank, peak.radius) * 1.12, cell => cell.peaks.push(peak))
    return cells
  }
}
