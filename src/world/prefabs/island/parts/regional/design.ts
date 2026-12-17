import type { IslandBiome } from '../../../../biomes'
import { regionalBlockIds } from '../../../../regional-block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { definePrefab, type PrefabDesign, type PrefabSite } from '../../prefab-design'
import type { PrefabProfile } from '../../prefab-profile'
import type { RegionalMaterials } from './fittings'

export type RegionalShape = (prefab: IslandPrefab, materials: RegionalMaterials) => void
interface RegionalDesign {
  lore: PrefabDesign['lore']
  id: string
  biome: IslandBiome
  name: string
  site: PrefabSite
  profile: PrefabProfile
  residents?: PrefabDesign['residents']
  furnishing: number
  roof?: number
}

export function defineRegionalSite({ lore, id, biome, name, site, profile, residents, furnishing, roof }: RegionalDesign, shape: RegionalShape) {
  return definePrefab({ lore, id: `regional-${id}`, name, family: 'regional', site, profile, residents, landmark: true, trimOffset: 0 },
    p => {
      shape(p, { accent: regionalBlockIds[biome], furnishing, roof })
      p.describe('Grundriss', `${p.maxX - p.minX + 1} × ${p.maxZ - p.minZ + 1} Blöcke`)
    })
}
