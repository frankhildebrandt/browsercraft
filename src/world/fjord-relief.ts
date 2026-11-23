import { Block } from './block-ids'
import { rockTerraces, smoothRelief } from './island-relief'
import type { IslandShape } from './island-shape'
import { hashAt, noise } from './noise'
import { WATERLINE } from './ocean'
import type { PrefabSite } from './prefabs/island/prefab-design'

const mix = (start: number, end: number, weight: number) => start + (end - start) * weight

export class FjordRelief {
  readonly reach: number
  readonly head: number
  readonly name: string
  private readonly mouthWidth: number
  private readonly wallHeight: number
  private readonly wallWidth: number
  private readonly bend: number
  private readonly phase: number
  private readonly landing: number
  private readonly east: number
  private readonly north: number

  constructor(private readonly seed: number, outline: IslandShape) {
    const roll = (slot: number) => hashAt(slot, 2578, 0, seed)
    const span = Math.min(outline.width, outline.depth)
    const { angle, reach } = chooseInlet(outline, roll(0))
    this.east = Math.sin(angle)
    this.north = Math.cos(angle)
    this.reach = reach
    this.head = Math.max(37, Math.min(reach * .46, reach - 27))
    const broad = roll(1) > .53
    this.name = broad ? 'Breite Windförde' : 'Tiefe Felsklamm'
    this.mouthWidth = Math.min(96, .142 * reach + (broad ? 12 : 7), span * .12)
    this.wallWidth = Math.min(93, 17 + this.mouthWidth * .86)
    const regional = 1 - Math.exp(-(span - 256) / 1400)
    this.wallHeight = 64 + 40 * roll(2) + 72 * regional
    this.bend = (roll(3) > .5 ? 1 : -1) * Math.min(this.mouthWidth * .68, .08 * (reach - this.head))
    this.phase = roll(4) * Math.PI * 2
    this.landing = mix(.34, .70, roll(5))
  }

  /** Convert distance along the inlet and an offset from its center to world coordinates. */
  point(u: number, offset = 0): [number, number] {
    const v = this.center(u) + offset
    return [u * this.east + v * this.north, v * this.east - u * this.north]
  }

  private progress(u: number) { return smoothRelief(this.head, this.reach, u) }

  private center(u: number) {
    const t = this.progress(u)
    return this.bend * (Math.sin(this.phase + t * 4.6) - Math.sin(this.phase))
  }

  private width(u: number) { return this.mouthWidth * mix(.48, 1, this.progress(u)) }

  private bank(x: number, z: number) {
    const u = x * this.east - z * this.north
    if (u < this.head - this.mouthWidth - this.wallWidth || u > this.reach + this.mouthWidth * 2) return
    const v = x * this.north + z * this.east - this.center(u)
    if (Math.abs(v) > this.mouthWidth + this.wallWidth * 2) return
    const tip = Math.max(0, this.head - u) * 1.45
    const rough = (noise(x / 15, z / 17, this.seed + 2580) - .5) * Math.min(12, this.mouthWidth * .3)
    return { edge: Math.hypot(v, tip) - this.width(u) + rough, v, u }
  }

  /** Cut a connected sea inlet and lift its rocky sides while leaving the starter clearing intact. */
  height(natural: number, x: number, z: number, coast: number) {
    const bank = this.bank(x, z)
    if (!bank || bank.edge >= this.wallWidth * 1.9 || Math.hypot(x, z) < 27) return natural
    const { edge, v, u } = bank
    if (edge <= 0) {
      const bed = mix(5, WATERLINE - 1, smoothRelief(-this.width(u) * .74, .7, edge))
      return Math.min(natural, bed)
    }
    if (coast < 0) return natural
    const progress = this.progress(u)
    const coastal = smoothRelief(2, 49, coast)
    const back = smoothRelief(29, 50, Math.hypot(x, z))
    const breach = 1 - smoothRelief(.045, .23, Math.abs(progress - (v > 0 ? this.landing : 1 - this.landing)))
    const ledge = mix(3, 14 + this.mouthWidth * .14, breach)
    const shoulder = smoothRelief(ledge, this.wallWidth * mix(.62, 1.30, breach), edge)
    const folds = noise(x / 53, z / 62, this.seed + 2581)
    const cliff = Math.max(natural, (WATERLINE + 2 + this.wallHeight * mix(.62, 1.25, folds)) * coastal)
    const rock = mix(cliff, rockTerraces(cliff, 12), .39 * (1 - breach))
    const passHeight = Math.min(rock, WATERLINE + 1 + Math.max(0, edge - ledge) * 1.12)
    const bankHeight = mix(mix(WATERLINE + 1, rock, shoulder), passHeight, breach)
    const influence = back * smoothRelief(0, 8, coast) * (1 - smoothRelief(this.wallWidth * .88, this.wallWidth * 1.9, edge))
    return mix(natural, bankHeight, influence)
  }

  layer(x: number, z: number, height: number, grain: number): [top: number, fill: number] {
    const bank = this.bank(x, z)
    if (height <= WATERLINE + 3) return [Block.FjordShingle, Block.FjordGneiss]
    if (height > 154 + grain * 25) return [Block.SnowyGranite, Block.FjordGneiss]
    if (bank && bank.edge < this.wallWidth * (.54 + .31 * grain) && height > WATERLINE + 13) {
      return [Block.FjordGneiss, Block.FjordGneiss]
    }
    return [grain > .72 ? Block.PineDuff : Block.FjordTurf, Block.FjordGneiss]
  }

  treeCover(x: number, z: number, height: number) {
    const bank = this.bank(x, z)
    if (bank && bank.edge < this.wallWidth * .63 && height > WATERLINE + 12) return .10
    return 1 - .70 * smoothRelief(107, 143, height)
  }

  /** Place themed sites along both banks, on shelf ledges and above the water. */
  landmarkSite(site: PrefabSite, attempt: number, seed: number): [number, number] {
    const roll = (tag: number) => hashAt(attempt, tag, 0, seed)
    const u = mix(this.head - 4, this.reach * .99, roll(2583))
    const coast = this.width(u)
    const offset = site === 'reef' ? coast * mix(.55, .94, roll(2584)) : site === 'shore' ? coast + mix(4, 22, roll(2584)) :
      coast + this.wallWidth * mix(.57, 1.9, roll(2584))
    return this.point(u, (roll(2585) < .5 ? -1 : 1) * offset)
  }
}

/** Favor headlands with broad terrain behind the inlet and leave the southern dock approach intact. */
function chooseInlet(outline: IslandShape, seed: number) {
  const span = Math.min(outline.width, outline.depth)
  const stride = Math.max(4, span / 100)
  const phase = (seed - .5) * .33
  let best = { angle: phase, reach: span * .26, score: -Infinity }
  for (const heading of [0, -.24, .24, -.48, .48, -.73, .73, -.95, .95, -1.19, 1.19, -1.46, 1.46, -1.79, 1.79]) {
    const angle = heading + phase, dx = Math.sin(angle), dz = -Math.cos(angle)
    let reach = 0, score = 0
    for (let u = span * .10; u < span * .56; u += stride) {
      const x = u * dx, z = u * dz
      const center = outline.inlandDistance(x, z)
      if (center < 0 && reach) break
      if (center < 0) continue
      reach = u
      const side = Math.min(u * .37, span * .135)
      const west = outline.inlandDistance(x + dz * side, z - dx * side)
      const east = outline.inlandDistance(x - dz * side, z + dx * side)
      score += 1 + 2 * smoothRelief(0, span * .09, Math.min(west, east))
    }
    score *= 1 - smoothRelief(1.15, 2.2, Math.abs(angle)) * .24
    if (score > best.score) best = { angle, reach: Math.max(span * .18, reach), score }
  }
  return best
}
