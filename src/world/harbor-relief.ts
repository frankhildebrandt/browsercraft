import { islandMin } from './grid'
import { smoothRelief } from './island-relief'
import type { IslandShape } from './island-shape'
import { hashAt, noise } from './noise'
import { islandCoastHeight, WATERLINE } from './ocean'

const profiles = {
  beach: { name: 'Flache Küste', width: 112, inland: 139, core: .49, rise: 12, waves: 4 },
  hills: { name: 'Sanfte Küstenhügel', width: 69, inland: 102, core: .48, rise: 26, waves: 17 },
  valley: { name: 'Talbucht', width: 52, inland: 148, core: .42, rise: 20, waves: 10 },
  cliffs: { name: 'Felsbucht', width: 27, inland: 49, core: .24, rise: 19, waves: 7 },
} as const

export class HarborRelief {
  readonly shoreZ: number
  private readonly profile: typeof profiles[keyof typeof profiles]
  private readonly width: number
  private readonly inland: number
  private readonly bend: number
  private readonly strength: number

  constructor(private readonly seed: number, outline: IslandShape) {
    const roll = hashAt(0, 2311, 0, seed)
    this.profile = profiles[roll < .14 ? 'cliffs' : roll < .46 ? 'beach' : roll < .77 ? 'hills' : 'valley']
    const scale = Math.min(3.7, 1 + .42 * Math.log2(outline.scale))
    this.width = this.profile.width * scale
    this.inland = this.profile.inland * scale
    this.bend = (hashAt(0, 2312, 0, seed) - .5) * this.width * .85
    this.strength = .46 + .54 * smoothRelief(1, 2.25, outline.scale)
    let z = islandMin(outline.depth) + outline.depth - 1
    while (z > 20 && Math.max(outline.inlandDistance(-1, z), outline.inlandDistance(0, z), outline.inlandDistance(1, z)) < 7) z--
    this.shoreZ = z
  }

  get name() { return this.profile.name }

  protects(x: number, z: number) { return this.weight(x, z) > .08 }

  private weight(x: number, z: number) {
    const inland = this.shoreZ - z
    if (inland < -26 || inland > this.inland || Math.abs(x) > this.width * 1.5) return 0
    const progress = Math.max(0, inland / this.inland)
    const side = (x - this.bend * smoothRelief(0, .55, progress)) / this.width
    return (1 - smoothRelief(this.profile.core, 1, Math.hypot(side, progress))) * this.strength
  }

  /** Open a coastal corridor while preserving the original waterline and distant summits. */
  height(natural: number, x: number, z: number, coast: number) {
    if (natural <= WATERLINE || coast < 8) return natural
    const weight = this.weight(x, z)
    if (!weight) return natural
    const inland = this.shoreZ - z
    const waves = (noise(x / 43, z / 57, this.seed + 2313) - .25) * this.profile.waves
    const ceiling = islandCoastHeight(coast, WATERLINE + 6 + this.profile.rise * smoothRelief(3, 85, inland) + waves)
    return natural - Math.max(0, natural - ceiling) * weight
  }
}
