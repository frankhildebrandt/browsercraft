import { Block } from './block-ids'
import type { IslandBiome } from './biomes'
import { treeBlocks } from '../blocks/definitions/trees/catalog'
import { GROWTH_STAGES, MAX_LEAF_BUNDLE, TREE_SEED_BASE, litterOffset, litterStates } from '../blocks/families/sapling-block'
import type { TreeSeed } from '../blocks/families/sapling-block'

export { GROWTH_STAGES }
export type { TreeSeed }

const treeSeeds = treeBlocks.map(block => block.seed)
const seedByLeaves = new Map(treeSeeds.filter(seed => !seed.biome).map(seed => [seed.leaves, seed]))
const localSeeds = new Map(treeSeeds.filter(seed => seed.biome).map(seed => [`${seed.leaves}:${seed.biome}`, seed]))
export function seedForLeaves(id: number, biome: IslandBiome) {
  const seed = seedByLeaves.get(id)
  return seed && (localSeeds.get(`${id}:${biome}`) ?? seed)
}
export const saplings = new Map(treeSeeds.flatMap(seed => Array.from({ length: GROWTH_STAGES }, (_, stage) =>
  [seed.id + stage, { seed, stage }] as const)))
export interface LeafBundle { seed: TreeSeed; count: number; seeds: number }
export const leafLitter = new Map<number, LeafBundle>(treeSeeds.flatMap(seed => litterStates.map(({ count, seeds }, offset) =>
  [seed.litter + offset, { seed, count, seeds }] as const)))
export const isLeafLitter = (id: number) => id >= TREE_SEED_BASE && leafLitter.has(id)

export function combinedLeafLitter(first: number, second: number) {
  const a = leafLitter.get(first), b = leafLitter.get(second)
  if (!a || !b || a.seed.id !== b.seed.id || a.count + b.count > MAX_LEAF_BUNDLE) return
  return a.seed.litter + litterOffset(a.count + b.count, a.seeds + b.seeds)
}

const soils = new Set<number>([Block.Meadow, Block.Earth, Block.TilledEarth, Block.Sand, Block.DuneSand, Block.CoralSand,
  Block.RedSand, Block.WhiteSand, Block.JungleSoil, Block.PineDuff, Block.DarkSoil, Block.DryGrass, Block.AlpineTurf,
  Block.Peat, Block.Silt, Block.Mud, Block.Moss, Block.RedClay, Block.AmberClay, Block.Terracotta, Block.Snow, Block.RedDust, Block.SpringLoam, Block.SteppeDust, Block.FallowTurf, Block.GloomClay])
export const canPlantTreeOn = (id: number) => soils.has(id)
