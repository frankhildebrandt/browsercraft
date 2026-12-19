import { Block } from '../../block-ids'
import type { IslandBiome } from '../../biomes'
import { foodForBiome } from '../../foods'
import type { PrefabPalette } from '../../prefabs/island/prefab-builder'
import type { MoonBiome } from '../biomes'

/** Local building stone of each moon, which the diagnostics name for a find. */
const stones = {
  kratermeer: Block.GraniteAshlar, eisnadeln: Block.RimeShale, glutgraeben: Block.BasaltBricks,
  prismenhain: Block.VioletTuff, rostplateaus: Block.Ruststone,
} satisfies Record<MoonBiome, number>

/** Lunar designs choose their own materials; the palette only completes what every prefab carries. */
export function lunarPalette(biome: MoonBiome, provisions: IslandBiome): PrefabPalette {
  return {
    stone: stones[biome], trim: Block.MoonIvory, growth: Block.Pumice, light: Block.QuartzLantern,
    beam: Block.EngineCasting, wood: Block.TinPlate, food: foodForBiome.get(provisions)!,
  }
}
