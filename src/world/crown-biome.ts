import { Block } from './block-ids'
import type { ExpandedBiome } from './expanded-biomes'
import { smoothRelief } from 'slop3.js/terrain/relief'
import { noise } from './noise'
import { WATERLINE } from './ocean'

export const crownBiome = {
  kronenfall: {
    name: 'Kronenfall', terrain: [Block.FallowTurf, Block.CrownLimestone, Block.CrownMarl],
    tree: 'oak', log: Block.MapleLog, leaves: Block.AutumnLeaves, treeHeight: 4, density: .23,
    relief: [36, 7, 7, 2, 'grove', 13], accent: Block.GloomClay, minerals: [Block.IronOre, Block.SilverOre],
  },
} as const satisfies Record<string, ExpandedBiome>

export class CrownMarch {
  private readonly stretch: number

  constructor(private readonly seed: number, scale: number) {
    this.stretch = Math.sqrt(scale)
  }

  /** Broad ridges leave room for the former farms, roads and fortress courts. */
  height(coastal: number, x: number, z: number, coast: number) {
    const inland = smoothRelief(5, 25, coast) * smoothRelief(21, 45, Math.hypot(x, z))
    if (inland === 0) return coastal
    const wide = noise(x / (116 * this.stretch), z / (92 * this.stretch), this.seed + 2931)
    const spur = smoothRelief(.44, .91, noise((x + z * .42) / (67 * this.stretch), z / (94 * this.stretch), this.seed + 2932))
    const vale = this.wetness(x, z)
    const grade = 42 + wide * 11 + spur * 26 - vale * 6
    return Math.floor(coastal + (grade - coastal) * inland * .85)
  }

  layer(x: number, z: number, height: number, coast: number, grain: number): [number, number] {
    if (height <= WATERLINE + 3 && coast < 16) return [Block.CrownMarl, Block.CrownLimestone]
    if (height > WATERLINE + 31 + grain * 8 || grain > .79) return [Block.CrownLimestone, Block.CrownLimestone]
    return [this.wetness(x, z) > .58 || grain < .28 ? Block.GloomClay : Block.FallowTurf, Block.CrownLimestone]
  }

  treeCover(x: number, z: number) {
    const grove = noise(x / 34, z / 35, this.seed + 2934)
    return (.35 + .85 * smoothRelief(.43, .72, grove)) * (1 - .75 * this.wetness(x, z))
  }

  private wetness(x: number, z: number) {
    const scar = noise(x / (52 * this.stretch), z / (46 * this.stretch), this.seed + 2933)
    return smoothRelief(.45, .735, scar)
  }
}
