import type { IslandBiome } from '../../biomes'
import water from './definitions/water'
import mountain from './definitions/mountain'
import forest from './definitions/forest'
import field from './definitions/field'
import shore from './definitions/shore'
import submerged from './definitions/submerged'
import type { PrefabDesign, PrefabSite } from './prefab-design'

export class PrefabCatalog {
  readonly designs: readonly PrefabDesign[]
  readonly underwater: readonly PrefabDesign[]
  private readonly designsBySite = new Map<PrefabSite, PrefabDesign[]>()

  constructor(siteDesigns: readonly PrefabDesign[], underwater: readonly PrefabDesign[] = []) {
    this.underwater = [...underwater]
    this.designs = [...siteDesigns, ...this.underwater]
    for (const design of siteDesigns) {
      const pool = this.designsBySite.get(design.site)
      if (pool) pool.push(design)
      else this.designsBySite.set(design.site, [design])
    }
  }

  forSite(site: PrefabSite): readonly PrefabDesign[] { return this.designsBySite.get(site) ?? [] }
}

export const islandPrefabCatalog = new PrefabCatalog([...water, ...mountain, ...forest, ...field, ...shore], submerged)

const maritime = new Set<IslandBiome>(['suedsee', 'sumpf', 'mangroven', 'schlamm', 'mediterran', 'klippen', 'frostfjord',
  'kelpkueste', 'perlenlagune', 'leuchtmoor', 'kreidebruch'])
const upland = new Set<IslandBiome>(['alpen', 'kristallhochland', 'smaragdtal', 'zedernhochland', 'frostfjord', 'marmorkarst',
  'vulkan', 'kupfercanyon', 'basaltwueste', 'winterlande', 'klippen', 'koenigsgipfel', 'tafelkrone'])
const woodland = new Set<IslandBiome>(['temperate', 'nadelwald', 'birkenhain', 'herbstwald', 'mammutwald', 'nebelwald',
  'regenwald', 'ebenholzdschungel', 'mangroven', 'sumpf', 'zedernhochland'])
const sitesByBiome = new Map<IslandBiome, readonly PrefabSite[]>()

export function prefabSites(biome: IslandBiome): readonly PrefabSite[] {
  let sites = sitesByBiome.get(biome)
  if (!sites) {
    sites = ['field', 'field', 'shore', 'shallows', 'reef', 'forest', 'mountain',
      ...(maritime.has(biome) ? ['shore', 'shallows', 'reef'] as const : []),
      ...(woodland.has(biome) ? ['forest', 'forest', 'forest'] as const : []),
      ...(upland.has(biome) ? ['mountain', 'mountain', 'mountain'] as const : [])]
    sitesByBiome.set(biome, sites)
  }
  return sites
}
