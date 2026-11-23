import { Block } from './block-ids'
import type { ExpandedBiome } from './expanded-biomes'

export const aquaticBiomes = {
  mondseen: { name: 'Mondseen', terrain: [Block.Moss, Block.BlueSlate, Block.Travertine],
    tree: 'spruce', log: Block.LarchLog, leaves: Block.CedarLeaves, treeHeight: 4, density: .34,
    relief: [43, 7, 5, 2, 'basin', 14], accent: Block.BlueSlate, minerals: [Block.Amethyst, Block.SilverOre] },
  leuchtmoor: { name: 'Leuchtmoor', terrain: [Block.Peat, Block.DarkSoil, Block.Mud],
    tree: 'willow', log: Block.MangroveLog, leaves: Block.WillowLeaves, treeHeight: 4, density: .49,
    relief: [32, 8, 4, 2, 'delta', 17], accent: Block.Moss, minerals: [Block.CopperOre, Block.Jade] },
  kelpkueste: { name: 'Tangwälder', terrain: [Block.PineDuff, Block.BlueSlate, Block.Shale],
    tree: 'pine-scrub', log: Block.CedarLog, leaves: Block.Needles, treeHeight: 3, density: .32,
    relief: [39, 6, 5, 4, 'ridge', 22], accent: Block.Shale, minerals: [Block.TinOre, Block.SapphireOre] },
  perlenlagune: { name: 'Perlenlagune', terrain: [Block.Meadow, Block.CoralSand, Block.WhiteSand],
    tree: 'palm', log: Block.AcaciaLog, leaves: Block.PalmLeaves, treeHeight: 6, density: .28,
    relief: [31, 6, 5, 2, 'basin', 17], accent: Block.Travertine, minerals: [Block.Quartz, Block.OpalOre] },
} as const satisfies Record<string, ExpandedBiome>
