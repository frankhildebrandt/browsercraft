import { Block } from './block-ids'
import { smoothRelief } from 'slop3.js/terrain/relief'
import { noise } from './noise'
import type { ExpandedBiome } from './expanded-biomes'

export const necropolisBiome = {
  nebelkrone: {
    name: 'Nebelkrone', terrain: [Block.AshenMoor, Block.GraveShale, Block.PaleScree],
    tree: 'willow', log: Block.EbonyLog, leaves: Block.EbonyLeaves, treeHeight: 4, density: .065,
    relief: [37, 8, 7, 4, 'basin', 13], accent: Block.GraveShale, minerals: [Block.IronOre, Block.Amethyst],
  },
} as const satisfies Record<string, ExpandedBiome>

/** Leave room for moor paths and ruin foundations between the crests and coastal pools. */
export function necropolisTerrace(height: number, x: number, z: number, inland: number, seed: number, scale: number) {
  const shelf = 43 + noise(x / 68, z / 75, seed + 2713) * 9
  const land = smoothRelief(6, 23, inland) * smoothRelief(20, 39, Math.hypot(x, z))
  const shelter = .86 - .27 * smoothRelief(1, 5, scale)
  return Math.floor(height + (shelf - height) * land * shelter)
}
