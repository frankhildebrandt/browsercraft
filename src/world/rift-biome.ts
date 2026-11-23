import { Block } from './block-ids'
import type { ExpandedBiome } from './expanded-biomes'

export const riftBiome = {
  rotbruch: {
    name: 'Rotbruch', terrain: [Block.RedDust, Block.ScarRock, Block.GlassScree],
    tree: 'pine-scrub', log: Block.AcaciaLog, leaves: Block.AcaciaLeaves, treeHeight: 3, density: .022,
    relief: [43, 11, 6, 3, 'karst', 11], accent: Block.ScarRock, minerals: [Block.Sulfur, Block.RubyOre],
  },
} as const satisfies Record<string, ExpandedBiome>
