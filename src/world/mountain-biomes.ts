import { Block } from './block-ids'
import type { ExpandedBiome } from './expanded-biomes'

export const mountainBiomes = {
  koenigsgipfel: { name: 'Königsgipfel', terrain: [Block.AlpineTurf, Block.Granite, Block.Shale],
    tree: 'spruce', log: Block.LarchLog, leaves: Block.Needles, treeHeight: 5, density: .39,
    relief: [33, 5, 5, 3, 'grove', 8], accent: Block.Granite, minerals: [Block.SilverOre, Block.Quartz] },
  kreidebruch: { name: 'Kreidebruch', terrain: [Block.DryGrass, Block.Shale, Block.WhiteSand],
    tree: 'pine-scrub', log: Block.CedarLog, leaves: Block.CedarLeaves, treeHeight: 4, density: .18,
    relief: [32, 7, 4, 3, 'ridge', 11], accent: Block.Chalk, minerals: [Block.TinOre, Block.OpalOre] },
  tafelkrone: { name: 'Tafelkrone', terrain: [Block.RedSand, Block.Sandstone, Block.RedClay],
    tree: 'pine-scrub', log: Block.AcaciaLog, leaves: Block.AcaciaLeaves, treeHeight: 4, density: .13,
    relief: [34, 7, 4, 2, 'ridge', 13], accent: Block.Ruststone, minerals: [Block.CopperOre, Block.GarnetOre] },
} as const satisfies Record<string, ExpandedBiome>

export type MountainBiome = keyof typeof mountainBiomes
export const isMountainBiome = (id: string): id is MountainBiome => Object.hasOwn(mountainBiomes, id)
