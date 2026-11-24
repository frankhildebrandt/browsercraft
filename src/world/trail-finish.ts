import { Block } from './block-ids'
import type { IslandBiome } from './biomes'
import type { TrailCell } from './graded-trail'
import { hashAt } from './noise'
import { trailMaterials } from './trail-engineering'

/** Blend regional surface materials in short irregular patches along the same route. */
export function finishTrail(cells: readonly TrailCell[], biome: IslandBiome, overgrown: boolean, seed: number) {
  const style = trailMaterials(biome, seed, cells.at(-1)!.at)
  const palette = overgrown ? [Block.MossCobble, Block.MossCobble, Block.Moss, Block.Moss, Block.Earth]
    : ['frostfjord', 'winterlande', 'reifgrat', 'nordwerk'].includes(biome)
      ? [Block.SlateAshlar, Block.BlueSlate, Block.SlateAshlar, Block.SnowyGranite, Block.SnowyGranite]
      : ['sumpf', 'mangroven', 'schlamm', 'leuchtmoor', 'sporendelta'].includes(biome)
        ? [style.wood, style.wood, style.wood, Block.MossCobble, Block.Peat]
        : ['wueste', 'gipsduenen', 'salzpfanne', 'grauweite', 'steppe'].includes(biome)
          ? [Block.SandstoneAshlar, Block.Sandstone, style.stone, style.stone, style.trim]
          : [style.paving, style.paving, style.paving, style.stone, style.trim]
  return cells.map(cell => {
    if (cell.work) return cell
    const [x, , z] = cell.at
    const roll = .63 * hashAt(Math.floor(x / 3), 4800, Math.floor(z / 3), seed) + .37 * hashAt(x, 4801, z, seed)
    const surface = palette[Math.floor(roll * palette.length)]
    return { ...cell, surface }
  })
}
