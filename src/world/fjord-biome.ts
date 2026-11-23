import { Block } from './block-ids'
import type { ExpandedBiome } from './expanded-biomes'

export const fjordBiome = {
  windklamm: {
    name: 'Windklamm', terrain: [Block.FjordTurf, Block.FjordGneiss, Block.FjordShingle],
    tree: 'spruce', log: Block.LarchLog, leaves: Block.Needles, treeHeight: 8, density: .62,
    relief: [39, 10, 11, 4, 'grove', 19], accent: Block.FjordTurf, minerals: [Block.IronOre, Block.GarnetOre],
  },
} as const satisfies Record<string, ExpandedBiome>
