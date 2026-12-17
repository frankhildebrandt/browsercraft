import type { IslandBiome } from '../../biomes'
import { offshoreShare, type PrefabCatalog } from './catalog'
import type { PrefabDesign, PrefabSite } from './prefab-design'

const offshore = (site: PrefabSite) => site === 'reef' || site === 'shallows'

/** Reserve the first half of the search for new families. Only successful sites use a share. */
export class DiscoveryMix {
  readonly attempts: number
  private readonly used = new Set<string>()
  private readonly families = new Map<string, number>()
  private readonly familyLimit: number
  private remainingOffshore: number

  constructor(private readonly catalog: PrefabCatalog, biome: IslandBiome, target: number, private readonly balanced: boolean) {
    this.attempts = balanced ? Math.min(2400, 170 * target) : Math.min(520, 42 * target)
    this.familyLimit = Math.max(2, Math.ceil(target / 12))
    this.remainingOffshore = Math.ceil(target * offshoreShare(biome))
  }

  candidate(site: PrefabSite, attempt: number, roll: (tag: number) => number) {
    if (!this.balanced) {
      const pool = this.catalog.forSite(site)
      const design = pool[Math.floor(roll(604) * pool.length)]
      if (design && (!this.used.has(design.id) || roll(605) >= .8)) return design
      return
    }
    if (offshore(site) && !this.remainingOffshore) return
    const design = this.catalog.pick(site, roll(604))
    if (!design || this.used.has(design.id)) return
    const limit = attempt < this.attempts / 2 ? 1 : this.familyLimit
    if ((this.families.get(design.family) ?? 0) < limit) return design
  }

  accept({ id, site, family }: PrefabDesign) {
    this.used.add(id)
    this.families.set(family, (this.families.get(family) ?? 0) + 1)
    if (offshore(site)) this.remainingOffshore--
  }
}
