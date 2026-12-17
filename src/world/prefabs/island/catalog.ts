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
  private readonly families = new Map<PrefabSite, PrefabDesign[][]>()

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
    for (const [site, designs] of this.designsBySite) {
      const families = new Map<string, PrefabDesign[]>()
      for (const design of designs) {
        const family = families.get(design.family)
        if (family) family.push(design)
        else families.set(design.family, [design])
      }
      this.families.set(site, [...families.values()])
    }
  }

  /** Give a family one share of a site, independent of how many variants it contains. */
  pick(site: PrefabSite, roll: number) {
    const families = this.families.get(site)
    if (!families) return
    const index = roll * families.length
    const group = families[Math.floor(index)]
    return group[Math.floor((index % 1) * group.length)]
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

export function offshoreShare(biome: IslandBiome) { return maritime.has(biome) ? .5 : .3 }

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
