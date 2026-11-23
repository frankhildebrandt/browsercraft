import { validIslandBiome, type IslandBiome } from '../../../../biomes'
import type { PrefabDesign } from '../../prefab-design'

const designs = import.meta.glob<PrefabDesign>(['./**/*.ts', '!./index.ts'], { eager: true, import: 'default' })
const byBiome = new Map<IslandBiome, PrefabDesign[]>()
for (const [path, design] of Object.entries(designs).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) {
  const biome = path.split('/')[1]
  if (!validIslandBiome(biome)) throw new Error(`Unbekanntes Biom für Fundort ${path}.`)
  const entries = byBiome.get(biome)
  if (entries) entries.push(design)
  else byBiome.set(biome, [design])
}

export const regionalSites: ReadonlyMap<IslandBiome, readonly PrefabDesign[]> = byBiome
