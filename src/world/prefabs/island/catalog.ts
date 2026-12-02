import type { IslandBiome } from '../../biomes'
import water from './definitions/water'
import mountain from './definitions/mountain'
import forest from './definitions/forest'
import field from './definitions/field'
import shore from './definitions/shore'
import submerged from './definitions/submerged'
import urban from './definitions/urban'
import landmarks from './definitions/landmarks'
import { expeditionLandmarks } from './definitions/expeditions'
import { regionalSites } from './definitions/regional'
import type { PrefabDesign, PrefabSite } from './prefab-design'

export class PrefabCatalog {
  readonly designs: readonly PrefabDesign[]
  readonly underwater: readonly PrefabDesign[]
  private readonly designsBySite = new Map<PrefabSite, PrefabDesign[]>()
  private readonly landmarksBySite = new Map<PrefabSite, PrefabDesign[]>()

  constructor(siteDesigns: readonly PrefabDesign[], underwater: readonly PrefabDesign[] = [],
    private readonly regional: Readonly<Partial<Record<IslandBiome, readonly PrefabDesign[]>>> = {},
    private readonly signatures: ReadonlyMap<IslandBiome, readonly PrefabDesign[]> = new Map()) {
    this.underwater = [...underwater]
    const regionals = [...new Set(Object.values(regional).flat())]
    this.designs = [...siteDesigns, ...this.underwater, ...regionals.filter(p => p.infill !== 'afterTrails'),
      ...[...signatures.values()].flat(), ...regionals.filter(p => p.infill === 'afterTrails')]
    for (const design of siteDesigns) {
      const groups = design.landmark ? this.landmarksBySite : this.designsBySite
      const pool = groups.get(design.site)
      if (pool) pool.push(design)
      else groups.set(design.site, [design])
    }
  }

  forSite(site: PrefabSite): readonly PrefabDesign[] { return this.designsBySite.get(site) ?? [] }
  landmarksFor(site: PrefabSite): readonly PrefabDesign[] { return this.landmarksBySite.get(site) ?? [] }
  regionalFor(biome: IslandBiome): readonly PrefabDesign[] { return this.regional[biome] ?? [] }
  signaturesFor(biome: IslandBiome): readonly PrefabDesign[] { return this.signatures.get(biome) ?? [] }
}

export const islandPrefabCatalog = new PrefabCatalog([...water, ...mountain, ...forest, ...field, ...shore, ...urban, ...landmarks],
  submerged, expeditionLandmarks, regionalSites)

const maritime = new Set<IslandBiome>(['suedsee', 'sumpf', 'mangroven', 'schlamm', 'mediterran', 'klippen', 'frostfjord',
  'kelpkueste', 'perlenlagune', 'leuchtmoor', 'kreidebruch', 'flutgarten', 'sturmwerften', 'sporendelta', 'windklamm'])
const upland = new Set<IslandBiome>(['alpen', 'kristallhochland', 'smaragdtal', 'zedernhochland', 'frostfjord', 'marmorkarst',
  'vulkan', 'kupfercanyon', 'basaltwueste', 'winterlande', 'klippen', 'koenigsgipfel', 'tafelkrone', 'reifgrat', 'windnadeln', 'sonnengeoden', 'nordwerk', 'windklamm', 'rotbruch'])
const woodland = new Set<IslandBiome>(['temperate', 'nadelwald', 'birkenhain', 'herbstwald', 'mammutwald', 'nebelwald',
  'regenwald', 'ebenholzdschungel', 'mangroven', 'sumpf', 'zedernhochland', 'wurzelwildnis', 'daemmerhain', 'nebelterrassen', 'windklamm'])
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
