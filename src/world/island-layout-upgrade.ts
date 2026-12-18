import { islandBiome, type WorldBiome } from './biomes'
import { GENERATOR_VERSION } from './grid'
import type { IslandLayout } from './island-admin'
import { islandOutline } from './island-outlines'
import { islandDimensions } from './island-size'

/** Resolve the previous layout's settings without running its terrain generator. */
export function upgradedLayout({ seed, generator, biome, width, depth, shape }: Partial<Omit<IslandLayout, 'biome'>> & { seed: string; generator: number; biome?: WorldBiome }) {
  return {
    seed, generator: GENERATOR_VERSION,
    biome: biome ?? islandBiome(seed, generator),
    ...islandDimensions(seed, generator, width, depth),
    shape: islandOutline(seed, generator, shape),
  }
}
