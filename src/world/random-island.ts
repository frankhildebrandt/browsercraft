import { biomes } from './biomes'
import type { BiomeId } from './biomes'
import type { IslandEnvironment, IslandLayout } from './island-admin'
import { islandOutlines } from './island-outlines'
import type { IslandOutline } from './island-outlines'
import { islandSizes } from './island-size'
import { DAY_LENGTH, skyPresets, timeForSky } from './night-sky'
import type { SkyPreset } from './night-sky'
import { hashAt, seedHash } from './noise'
import { weatherChoices } from './weather'

const climates = ['temperate', ...Object.keys(biomes) as BiomeId[]] as const
const shapes = Object.keys(islandOutlines) as IslandOutline[]
const skies = Object.keys(skyPresets) as SkyPreset[]

/** Derive the proposed layout and a suitable starting time for the chosen sky. */
export function randomIslandSettings(seed: string): IslandLayout & { environment: IslandEnvironment } {
  const hash = seedHash(seed)
  const sample = (channel: number) => hashAt(0, channel, 0, hash)
  const choose = <T>(choices: readonly T[], channel: number) => choices[Math.floor(sample(channel) * choices.length)]
  const skyOverride = sample(805) < .5 ? null : choose(skies, 806)
  const [width, depth] = choose(islandSizes, 802)
  return {
    seed,
    biome: choose(climates, 801),
    width, depth,
    shape: choose(shapes, 803),
    environment: {
      time: timeForSky(sample(804) * DAY_LENGTH, skyOverride),
      weatherOverride: choose(weatherChoices, 807)[0],
      skyOverride,
    },
  }
}
