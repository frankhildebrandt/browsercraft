import { biomes } from './biomes'
import type { BiomeId } from './biomes'
import type { IslandEnvironment, IslandLayout } from './island-admin'
import { islandOutlines } from './island-outlines'
import type { IslandOutline } from './island-outlines'
import { islandSizes } from './island-size'
import { DAY_LENGTH } from './night-sky'
import { hashAt, seedHash } from './noise'

const climates = ['temperate', ...Object.keys(biomes) as BiomeId[]] as const
const shapes = Object.keys(islandOutlines) as IslandOutline[]

/** Derive the proposed layout and starting time from the seed. */
export function randomIslandSettings(seed: string): IslandLayout & { environment: IslandEnvironment } {
  const hash = seedHash(seed)
  const sample = (channel: number) => hashAt(0, channel, 0, hash)
  const choose = <T>(choices: readonly T[], channel: number) => choices[Math.floor(sample(channel) * choices.length)]
  const [width, depth] = choose(islandSizes, 802)
  return {
    seed,
    biome: choose(climates, 801),
    width, depth,
    shape: choose(shapes, 803),
    environment: {
      time: sample(804) * DAY_LENGTH,
      weatherOverride: null, skyOverride: null, effectOverride: null,
    },
  }
}
