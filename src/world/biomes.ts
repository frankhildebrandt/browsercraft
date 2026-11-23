import { Block } from './block-ids'
import { expandedBiomes } from './expanded-biomes'
import { BIOME_GENERATOR_VERSION, GEOLOGY_GENERATOR_VERSION, LARGE_ISLAND_GENERATOR_VERSION } from './grid'
import { hashAt, seedHash } from './noise'
import type { TreeKind } from './tree-crowns'

export interface Biome {
  name: string
  terrain: readonly [ground: number, fill: number, coast: number]
  tree: TreeKind
  leaves: number
  density: number
  treeHeight: number
}

const legacyBiomes = {
  mediterran: { name: 'Mediterran', terrain: [Block.Meadow, Block.Terracotta, Block.Limestone],
    tree: 'oak', leaves: Block.OliveLeaves, density: .36, treeHeight: 4 },
  sumpf: { name: 'Sumpf', terrain: [Block.Peat, Block.Peat, Block.Mud],
    tree: 'willow', leaves: Block.WillowLeaves, density: .64, treeHeight: 4 },
  wueste: { name: 'Wüste', terrain: [Block.DuneSand, Block.Sandstone, Block.DuneSand],
    tree: 'palm', leaves: Block.PalmLeaves, density: .07, treeHeight: 5 },
  steppe: { name: 'Steppe', terrain: [Block.DryGrass, Block.RedClay, Block.RedClay],
    tree: 'oak', leaves: Block.OliveLeaves, density: .18, treeHeight: 3 },
  vulkan: { name: 'Vulkan', terrain: [Block.Cinder, Block.Basalt, Block.Basalt],
    tree: 'pine-scrub', leaves: Block.Needles, density: .05, treeHeight: 3 },
  urban: { name: 'Urban', terrain: [Block.Concrete, Block.Stone, Block.Sand],
    tree: 'poplar', leaves: Block.Leaves, density: .13, treeHeight: 4 },
  regenwald: { name: 'Regenwald', terrain: [Block.JungleSoil, Block.Earth, Block.Sand],
    tree: 'jungle', leaves: Block.JungleLeaves, density: .86, treeHeight: 7 },
  nadelwald: { name: 'Nadelwald', terrain: [Block.PineDuff, Block.Earth, Block.Sand],
    tree: 'spruce', leaves: Block.Needles, density: .73, treeHeight: 5 },
  schlamm: { name: 'Schlamm', terrain: [Block.Mud, Block.Silt, Block.Silt],
    tree: 'willow', leaves: Block.WillowLeaves, density: .16, treeHeight: 3 },
  winterlande: { name: 'Winterlande', terrain: [Block.Snow, Block.Earth, Block.Snow],
    tree: 'spruce', leaves: Block.Needles, density: .48, treeHeight: 4 },
  alpen: { name: 'Alpen', terrain: [Block.AlpineTurf, Block.Granite, Block.Stone],
    tree: 'spruce', leaves: Block.Needles, density: .33, treeHeight: 5 },
  klippen: { name: 'Klippen', terrain: [Block.Chalk, Block.Shale, Block.Shale],
    tree: 'pine-scrub', leaves: Block.Needles, density: .12, treeHeight: 3 },
  suedsee: { name: 'Südsee', terrain: [Block.CoralSand, Block.Sand, Block.CoralSand],
    tree: 'palm', leaves: Block.PalmLeaves, density: .49, treeHeight: 5 },
} as const satisfies Record<string, Biome>

export const biomes = { ...legacyBiomes, ...expandedBiomes }
export type LegacyBiomeId = keyof typeof legacyBiomes
export type BiomeId = keyof typeof biomes
export type IslandBiome = BiomeId | 'temperate'
export const validBiome = (value: unknown): value is BiomeId => typeof value === 'string' && Object.hasOwn(biomes, value)
export const validIslandBiome = (value: unknown): value is IslandBiome => value === 'temperate' || validBiome(value)
const ids = Object.keys(biomes) as BiomeId[]
const legacyIds = Object.keys(legacyBiomes) as LegacyBiomeId[]

export function islandBiome(seed: string, generator: number): IslandBiome {
  if (generator < BIOME_GENERATOR_VERSION) return 'temperate'
  const separator = seed.indexOf(':')
  const prefix = separator < 0 ? '' : seed.slice(0, separator).toLowerCase()
  if (generator >= LARGE_ISLAND_GENERATOR_VERSION && prefix === 'temperate') return 'temperate'
  const pool: readonly BiomeId[] = generator < GEOLOGY_GENERATOR_VERSION ? legacyIds : ids
  return pool.find(id => id === prefix) ?? pool[Math.floor(hashAt(0, 253, 0, seedHash(seed)) * pool.length)]
}

export const biomeName = (id: IslandBiome) => id === 'temperate' ? 'Gemäßigte Insel' : biomes[id].name
