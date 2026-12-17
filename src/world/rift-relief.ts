import { mix as blend } from 'slop3.js/animation/interpolation'
import { Block } from './block-ids'
import { rockTerraces, smoothRelief } from 'slop3.js/terrain/relief'
import type { IslandShape } from 'slop3.js/terrain/islands'
import { hashAt, noise } from './noise'
import { WATERLINE } from './ocean'
import type { PrefabSite } from './prefabs/island/prefab-design'


export class RiftRelief {
  readonly lavaY: number
  readonly bridgeAxis: 0 | 1
  readonly length: number
  readonly name: string
  private readonly origin: readonly [number, number]
  private readonly width: number
  private readonly bench: number
  private readonly turn: number
  private readonly split: number
  private readonly branch: number

  constructor(private readonly seed: number, outline: IslandShape) {
    const roll = (slot: number) => hashAt(slot, 2611, 0, seed)
    const span = Math.min(outline.width, outline.depth)
    const placement = findRift(outline, roll(0))
    this.origin = placement.point
    this.bridgeAxis = placement.axis
    this.length = Math.round(Math.min(380, 27 + span * .16))
    const wide = roll(1) > .57
    this.name = wide ? 'Breite Schlackenrisse' : 'Enge Brandschlucht'
    this.width = Math.min(25, (wide ? 12 : 8) + span * .008)
    this.lavaY = WATERLINE + 8 + Math.floor(roll(2) * 5)
    this.bench = this.lavaY + 23 + 3 * Math.floor(roll(3) * 5)
    this.turn = roll(4) * 6.28
    this.split = (roll(5) > .5 ? 1 : -1) * this.width * (2.2 + roll(6))
    this.branch = (roll(7) - .5) * this.length * .8
  }

  /** Map the canyon's axis and perpendicular offset into world space. */
  point(along: number, offset = 0): [number, number] {
    const [x, z] = this.origin
    const across = this.center(along) + offset
    return this.bridgeAxis ? [x + across, z + along] : [x + along, z + across]
  }

  private center(along: number) {
    return this.width * (.40 * Math.sin(along / 46 + this.turn) + .26 * Math.sin(along / 19))
  }

  private channel(x: number, z: number) {
    const dx = x - this.origin[0], dz = z - this.origin[1]
    const u = this.bridgeAxis ? dz : dx, v = this.bridgeAxis ? dx : dz
    if (Math.abs(u) > this.length + this.width * 3 || Math.abs(v) > this.width * 7) return
    const center = this.center(u)
    const coarse = noise(x / 23, z / 25, this.seed + 2612)
    const lip = this.width * (.83 + coarse * .38)
    const trunk = Math.hypot(v - center, Math.max(0, Math.abs(u) - this.length) * 1.7) - lip
    const split = u - this.branch
    const branch = center + this.split * smoothRelief(0, this.length * .55, split)
    const fork = Math.hypot(v - branch, Math.max(0, -split, split - this.length * .66) * 1.7) - lip * .53
    const edge = Math.min(trunk, fork)
    const lava = trunk < -lip * .49 || fork < -lip * .31 && coarse > .47
    return { edge, u, lava }
  }

  private inland(x: number, z: number, coast: number) {
    return coast > 18 && Math.hypot(x, z) > 26 && (z < 8 || Math.abs(x) > 27)
  }

  height(natural: number, x: number, z: number, coast: number) {
    if (!this.inland(x, z, coast)) return natural
    const channel = this.channel(x, z)
    const inland = smoothRelief(18, 54, coast)
    const mesa = noise(x / 103, z / 84, this.seed + 2613)
    const shelves = rockTerraces(natural + smoothRelief(.45, .87, mesa) * 56, 8)
    const plateau = blend(natural, shelves, inland * .84)
    if (!channel || channel.edge > this.width * 2.5) return plateau
    const { edge, u, lava } = channel
    if (lava && coast > 28) return this.lavaY
    const ledge = 1 - smoothRelief(5, 30, Math.abs(u))
    const floor = this.lavaY + 2 + 4 * smoothRelief(-this.width * .7, 0, edge)
    const shoulder = blend(floor, blend(plateau, this.bench, ledge), smoothRelief(-2, this.width * 1.05, edge))
    const outside = smoothRelief(this.width * 1.37, this.width * 2.5, edge)
    return blend(plateau, blend(shoulder, plateau, outside), smoothRelief(18, 29, coast))
  }

  layer(x: number, z: number, height: number, coast: number, grain: number): [top: number, fill: number] {
    if (height <= WATERLINE + 2) return [Block.GlassScree, Block.ScarRock]
    const channel = this.inland(x, z, coast) ? this.channel(x, z) : undefined
    if (channel?.lava && coast > 28) return [Block.Lava, Block.Obsidian]
    if (Math.hypot(x, z) > 20 && channel && channel.edge < this.width * .85) {
      return [grain > .69 && channel.edge < 6 ? Block.Sulfur : Block.ScarRock, Block.ScarRock]
    }
    const scar = grain > .62 || height > 90 && grain > .35
    return [scar ? Block.ScarRock : Block.RedDust, Block.ScarRock]
  }

  landmarkSite(site: PrefabSite, attempt: number, seed: number): [number, number] | undefined {
    if (site !== 'field' && site !== 'mountain') return
    const roll = (tag: number) => hashAt(attempt, tag, 0, seed)
    const u = (roll(2614) - .5) * this.length * 1.75
    const offset = this.width * blend(1.8, 4.7, roll(2615))
    return this.point(u, roll(2616) < .5 ? offset : -offset)
  }
}

/** Pick an inland anchor with room for a canyon and two intact approaches. */
function findRift(shape: IslandShape, roll: number) {
  const span = Math.min(shape.width, shape.depth)
  const reach = Math.min(54, span * .086)
  const options: [number, number][] = [[-.43, -.34], [.38, -.44], [.56, .10], [-.56, .10], [.04, -.62]]
  const start = Math.floor(roll * options.length)
  let best = { point: shape.point(...options[start]), axis: 0 as 0 | 1, score: -Infinity }
  for (let i = 0; i < options.length; i++) {
    const p = shape.point(...options[(start + i) % options.length]).map(Math.round) as [number, number]
    if (Math.hypot(...p) < 37 || Math.abs(p[0]) < 38 && p[1] > 5) continue
    for (const axis of [0, 1] as const) {
      const [x, z] = p
      const cross = Math.min(shape.inlandDistance(x + axis * reach, z + (1 - axis) * reach),
        shape.inlandDistance(x - axis * reach, z - (1 - axis) * reach))
      const along = Math.min(shape.inlandDistance(x + (1 - axis) * reach, z + axis * reach),
        shape.inlandDistance(x - (1 - axis) * reach, z - axis * reach))
      const score = cross * .75 + along * .25 - i * .9
      if (score > best.score) best = { point: p, axis, score }
    }
  }
  return best
}
