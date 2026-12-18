import { Block } from './block-ids'
import { aquaticBiomes } from './aquatic-biomes'
import { expandedBiomes } from './expanded-biomes'
import { expeditionBiomes } from './expedition-biomes'
import { fjordBiome } from './fjord-biome'
import { riftBiome } from './rift-biome'
import { necropolisBiome } from './necropolis-biome'
import { steppeBiome } from './steppe-biome'
import { crownBiome } from './crown-biome'
import { islandLayoutSeed } from './expedition-density'
import { BIOME_GENERATOR_VERSION, FLORA_GENERATOR_VERSION, GEOLOGY_GENERATOR_VERSION, LARGE_ISLAND_GENERATOR_VERSION,
  MOUNTAIN_GENERATOR_VERSION, EXPEDITION_GENERATOR_VERSION, FJORD_GENERATOR_VERSION, RIFT_GENERATOR_VERSION, NECROPOLIS_GENERATOR_VERSION,
  STEPPE_GENERATOR_VERSION, CROWN_GENERATOR_VERSION } from './grid'
import { hashAt, seedHash } from './noise'
import { mountainBiomes } from './mountain-biomes'
import { isMoonBiome, moonBiomes, type MoonBiome } from './moon/biomes'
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

const establishedBiomes = { ...legacyBiomes, ...expandedBiomes }
export const biomes = { ...establishedBiomes, ...aquaticBiomes, ...mountainBiomes, ...expeditionBiomes, ...fjordBiome, ...riftBiome, ...necropolisBiome, ...steppeBiome, ...crownBiome }
export type LegacyBiomeId = keyof typeof legacyBiomes
export type BiomeId = keyof typeof biomes
export type IslandBiome = BiomeId | 'temperate'
export type WorldBiome = IslandBiome | MoonBiome
export const validBiome = (value: unknown): value is BiomeId => typeof value === 'string' && Object.hasOwn(biomes, value)
export const validIslandBiome = (value: unknown): value is IslandBiome => value === 'temperate' || validBiome(value)
export const validWorldBiome = (value: unknown): value is WorldBiome => validIslandBiome(value) || isMoonBiome(value)
const ids = Object.keys(establishedBiomes) as BiomeId[]
const aquaticIds = Object.keys(aquaticBiomes) as BiomeId[]
const mountainIds = Object.keys(mountainBiomes) as BiomeId[]
const expeditionIds = Object.keys(expeditionBiomes) as BiomeId[]
const legacyIds = Object.keys(legacyBiomes) as LegacyBiomeId[]

export function islandBiome(seed: string, generator: number): IslandBiome {
  if (generator < BIOME_GENERATOR_VERSION) return 'temperate'
  seed = islandLayoutSeed(seed, generator)
  const separator = seed.indexOf(':')
  const prefix = separator < 0 ? '' : seed.slice(0, separator).toLowerCase()
  if (generator >= LARGE_ISLAND_GENERATOR_VERSION && prefix === 'temperate') return 'temperate'
  const pool: readonly BiomeId[] = generator < GEOLOGY_GENERATOR_VERSION ? legacyIds : ids
  const hash = seedHash(seed)
  if (generator >= CROWN_GENERATOR_VERSION &&
    (prefix === 'kronenfall' || !validBiome(prefix) && hashAt(0, 2930, 0, hash) < .031)) return 'kronenfall'
  if (generator >= STEPPE_GENERATOR_VERSION &&
    (prefix === 'grauweite' || !validBiome(prefix) && hashAt(0, 2801, 0, hash) < .031)) return 'grauweite'
  if (generator >= NECROPOLIS_GENERATOR_VERSION &&
    (prefix === 'nebelkrone' || !validBiome(prefix) && hashAt(0, 2710, 0, hash) < .031)) return 'nebelkrone'
  if (generator >= RIFT_GENERATOR_VERSION && (prefix === 'rotbruch' || !validBiome(prefix) && hashAt(0, 2610, 0, hash) < .033)) return 'rotbruch'
  if (generator >= FJORD_GENERATOR_VERSION && (prefix === 'windklamm' || !validBiome(prefix) && hashAt(0, 2577, 0, hash) < .044)) return 'windklamm'
  const named = pool.find(id => id === prefix)
  if (named) return named
  if (generator >= MOUNTAIN_GENERATOR_VERSION) {
    const namedMountain = mountainIds.find(id => id === prefix)
    if (namedMountain) return namedMountain
  }
  if (generator >= FLORA_GENERATOR_VERSION) {
    if (aquaticIds.includes(prefix as BiomeId)) return prefix as BiomeId
    const expedition = generator >= EXPEDITION_GENERATOR_VERSION
    if (expedition && expeditionIds.includes(prefix as BiomeId)) return prefix as BiomeId
    if (expedition && hashAt(0, 2400, 0, hash) < .34) {
      return expeditionIds[Math.floor(hashAt(0, 2402, 0, hash) * expeditionIds.length)]
    }
    const roll = hashAt(0, 255, 0, hash)
    if (roll < .16) return aquaticIds[Math.floor(roll * aquaticIds.length / .16)]
    if (generator >= MOUNTAIN_GENERATOR_VERSION && roll < .32) return mountainIds[Math.floor((roll - .16) * mountainIds.length / .16)]
  }
  return pool[Math.floor(hashAt(0, 253, 0, hash) * pool.length)]
}

export const biomeName = (id: WorldBiome) => isMoonBiome(id) ? moonBiomes[id] : id === 'temperate' ? 'Gemäßigte Insel' : biomes[id].name
