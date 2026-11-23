import { Block } from './block-ids'
import type { Biome } from './biomes'
import { aquaticBiomes } from './aquatic-biomes'
import { mountainBiomes } from './mountain-biomes'
import { expeditionBiomes } from './expedition-biomes'
import { fjordBiome } from './fjord-biome'
import { riftBiome } from './rift-biome'
import { necropolisBiome } from './necropolis-biome'
import { steppeBiome } from './steppe-biome'
import { crownBiome } from './crown-biome'

type Relief = 'grove' | 'ridge' | 'basin' | 'delta' | 'dune' | 'karst' | 'canyon'

export interface ExpandedBiome extends Biome {
  log: number
  relief: readonly [base: number, broad: number, hills: number, detail: number, shape: Relief, strength: number]
  accent: number
  minerals: readonly [number, number]
  frozen?: true
  lava?: true
}

export const expandedBiomes = {
  birkenhain: { name: 'Birkenhain', terrain: [Block.Meadow, Block.DarkSoil, Block.WhiteSand],
    tree: 'poplar', log: Block.BirchLog, leaves: Block.BirchLeaves, treeHeight: 3, density: .68,
    relief: [32, 10, 6, 3, 'grove', 9], accent: Block.Moss, minerals: [Block.TinOre, Block.Amethyst] },
  herbstwald: { name: 'Herbstwald', terrain: [Block.DarkSoil, Block.AmberClay, Block.Silt],
    tree: 'oak', log: Block.MapleLog, leaves: Block.MapleLeaves, treeHeight: 5, density: .74,
    relief: [34, 9, 11, 3, 'ridge', 15], accent: Block.AmberClay, minerals: [Block.IronOre, Block.GarnetOre] },
  mammutwald: { name: 'Mammutwald', terrain: [Block.PineDuff, Block.DarkSoil, Block.Silt],
    tree: 'spruce', log: Block.RedwoodLog, leaves: Block.RedwoodLeaves, treeHeight: 12, density: .43,
    relief: [34, 9, 7, 4, 'grove', 18], accent: Block.Moss, minerals: [Block.Coal, Block.Jade] },
  mangroven: { name: 'Mangroven', terrain: [Block.Mud, Block.Peat, Block.Silt],
    tree: 'willow', log: Block.MangroveLog, leaves: Block.MangroveLeaves, treeHeight: 5, density: .68,
    relief: [29, 5, 4, 2, 'delta', 10], accent: Block.DarkSoil, minerals: [Block.CopperOre, Block.OpalOre] },
  savanne: { name: 'Savanne', terrain: [Block.DryGrass, Block.RedSand, Block.RedSand],
    tree: 'pine-scrub', log: Block.AcaciaLog, leaves: Block.AcaciaLeaves, treeHeight: 4, density: .18,
    relief: [32, 7, 5, 2, 'grove', 19], accent: Block.Ruststone, minerals: [Block.IronOre, Block.GoldOre] },
  zedernhochland: { name: 'Zedernhochland', terrain: [Block.PineDuff, Block.BlueSlate, Block.Shale],
    tree: 'spruce', log: Block.CedarLog, leaves: Block.CedarLeaves, treeHeight: 7, density: .54,
    relief: [35, 8, 4, 3, 'ridge', 37], accent: Block.BlueSlate, minerals: [Block.SilverOre, Block.SapphireOre] },
  nebelwald: { name: 'Nebelwald', terrain: [Block.Moss, Block.DarkSoil, Block.Serpentine],
    tree: 'oak', log: Block.CedarLog, leaves: Block.CedarLeaves, treeHeight: 6, density: .78,
    relief: [34, 8, 13, 4, 'basin', 16], accent: Block.Serpentine, minerals: [Block.CopperOre, Block.Jade] },
  ebenholzdschungel: { name: 'Ebenholzdschungel', terrain: [Block.JungleSoil, Block.DarkSoil, Block.WhiteSand],
    tree: 'jungle', log: Block.EbonyLog, leaves: Block.EbonyLeaves, treeHeight: 8, density: .79,
    relief: [36, 10, 13, 5, 'karst', 22], accent: Block.Moss, minerals: [Block.GoldOre, Block.EmeraldOre] },
  basaltwueste: { name: 'Basaltwüste', terrain: [Block.Basalt, Block.Obsidian, Block.Tuff],
    tree: 'pine-scrub', log: Block.CedarLog, leaves: Block.CedarLeaves, treeHeight: 3, density: .08,
    relief: [40, 7, 5, 3, 'canyon', 23], accent: Block.Obsidian, minerals: [Block.TitaniumOre, Block.DiamondOre], lava: true },
  aschelande: { name: 'Aschelande', terrain: [Block.Cinder, Block.Tuff, Block.Pumice],
    tree: 'pine-scrub', log: Block.LarchLog, leaves: Block.AutumnLeaves, treeHeight: 3, density: .09,
    relief: [33, 8, 4, 4, 'basin', 10], accent: Block.Pumice, minerals: [Block.Sulfur, Block.RubyOre], lava: true },
  salzpfanne: { name: 'Salzpfanne', terrain: [Block.SaltCrust, Block.Silt, Block.SaltCrust],
    tree: 'pine-scrub', log: Block.AcaciaLog, leaves: Block.AcaciaLeaves, treeHeight: 3, density: .06,
    relief: [31, 7, 4, 1, 'basin', 13], accent: Block.WhiteSand, minerals: [Block.Sulfur, Block.OpalOre] },
  gipsduenen: { name: 'Gipsdünen', terrain: [Block.WhiteSand, Block.Gypsum, Block.WhiteSand],
    tree: 'palm', log: Block.AcaciaLog, leaves: Block.AcaciaLeaves, treeHeight: 3, density: .07,
    relief: [31, 6, 4, 2, 'dune', 23], accent: Block.Gypsum, minerals: [Block.TinOre, Block.Quartz] },
  marmorkarst: { name: 'Marmorkarst', terrain: [Block.Marble, Block.Limestone, Block.Travertine],
    tree: 'pine-scrub', log: Block.CedarLog, leaves: Block.CedarLeaves, treeHeight: 4, density: .18,
    relief: [33, 8, 5, 3, 'karst', 39], accent: Block.Travertine, minerals: [Block.SilverOre, Block.Quartz] },
  kupfercanyon: { name: 'Kupfercanyon', terrain: [Block.Ruststone, Block.RedClay, Block.RedSand],
    tree: 'pine-scrub', log: Block.AcaciaLog, leaves: Block.AcaciaLeaves, treeHeight: 3, density: .12,
    relief: [43, 7, 4, 3, 'canyon', 27], accent: Block.Terracotta, minerals: [Block.CopperOre, Block.GarnetOre] },
  smaragdtal: { name: 'Smaragdtal', terrain: [Block.AlpineTurf, Block.Serpentine, Block.Shale],
    tree: 'spruce', log: Block.LarchLog, leaves: Block.AutumnLeaves, treeHeight: 5, density: .41,
    relief: [42, 8, 8, 3, 'canyon', 25], accent: Block.Serpentine, minerals: [Block.IronOre, Block.EmeraldOre] },
  frostfjord: { name: 'Frostfjord', terrain: [Block.Snow, Block.BlueSlate, Block.Snow],
    tree: 'spruce', log: Block.LarchLog, leaves: Block.AutumnLeaves, treeHeight: 5, density: .23,
    relief: [45, 8, 6, 4, 'canyon', 42], accent: Block.BlueSlate, minerals: [Block.TitaniumOre, Block.SapphireOre], frozen: true },
  kristallhochland: { name: 'Kristallhochland', terrain: [Block.BlueSlate, Block.Granite, Block.Marble],
    tree: 'spruce', log: Block.LarchLog, leaves: Block.AutumnLeaves, treeHeight: 5, density: .19,
    relief: [40, 9, 5, 4, 'ridge', 42], accent: Block.Amethyst, minerals: [Block.Quartz, Block.Amethyst] },
} as const satisfies Record<string, ExpandedBiome>

export type ExpandedBiomeId = keyof typeof expandedBiomes
const profiles: Readonly<Record<string, ExpandedBiome>> = {
  ...expandedBiomes, ...aquaticBiomes, ...mountainBiomes, ...expeditionBiomes, ...fjordBiome, ...riftBiome, ...necropolisBiome, ...steppeBiome, ...crownBiome,
}
export const expansionProfile = (id: string): ExpandedBiome | undefined =>
  Object.hasOwn(profiles, id) ? profiles[id] : undefined
