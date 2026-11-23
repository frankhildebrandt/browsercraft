import { islandBiome } from './biomes'
import { GENERATOR_VERSION } from './grid'
import type { IslandLayout } from './island-admin'
import { islandOutline } from './island-outlines'
import { islandWidth } from './island-size'

/** Resolve the previous layout's settings without running its terrain generator. */
export function upgradedLayout({ seed, generator, biome, width, shape }: Partial<IslandLayout> & { seed: string; generator: number }) {
  return {
    seed, generator: GENERATOR_VERSION,
    biome: biome ?? islandBiome(seed, generator),
    width: islandWidth(seed, generator, width),
    shape: islandOutline(seed, generator, shape),
  }
}
