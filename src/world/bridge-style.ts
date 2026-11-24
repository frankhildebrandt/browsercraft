import type { IslandBiome } from './biomes'
import { Block } from './block-ids'

const stoneBiomes = new Set<IslandBiome>(['urban', 'mediterran', 'alpen', 'klippen', 'marmorkarst',
  'grauweite', 'kronenfall', 'wueste', 'gipsduenen', 'vulkan', 'rotbruch', 'windklamm'])
const sandstoneBiomes = new Set<IslandBiome>(['grauweite', 'wueste', 'gipsduenen', 'rotbruch', 'windklamm'])
const slateBiomes = new Set<IslandBiome>(['alpen', 'klippen', 'frostfjord', 'reifgrat', 'winterlande'])

const hemp = { cable: Block.HempBridgeCable, hanger: Block.HempBridgeHanger, guard: Block.HempBridgeGuard, tip: Block.HempBridgeTip,
  span: 42, sag: 3.5, hangerSpacing: 5 }
const iron = { cable: Block.IronBridgeCable, hanger: Block.IronBridgeHanger, guard: Block.IronBridgeGuard, tip: Block.IronBridgeTip,
  span: 62, sag: 4.5, hangerSpacing: 8 }
const copper = { cable: Block.CopperBridgeCable, hanger: Block.CopperBridgeHanger, guard: Block.CopperBridgeGuard, tip: Block.CopperBridgeTip,
  span: 50, sag: 2.75, hangerSpacing: 6 }

export function bridgeStyle(biome: IslandBiome, hue: number) {
  const designs = biome === 'urban' || biome === 'sturmwerften' || biome === 'nordwerk' ? [iron, iron, copper]
    : biome === 'kupfercanyon' || biome === 'kupferarkaden' || biome === 'mediterran' ? [copper, copper, hemp]
    : biome === 'alpen' || biome === 'frostfjord' || biome === 'klippen' ? [iron, hemp, iron]
    : [hemp, copper, hemp]
  const parapet = sandstoneBiomes.has(biome) ? Block.SandstoneBridgeParapet
    : slateBiomes.has(biome) ? Block.SlateBridgeParapet : Block.StoneBridgeParapet
  return { ...designs[hue % designs.length], parapet, masonry: hue % (stoneBiomes.has(biome) ? 4 : 9) < 2 }
}
