import type { IslandBiome } from '../../../../biomes'
import { regionalBlockIds } from '../../../../regional-block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { definePrefab, type PrefabSite } from '../../prefab-design'
import type { PrefabProfile } from '../../prefab-profile'
import type { RegionalMaterials } from './fittings'

type RegionalShape = (prefab: IslandPrefab, materials: RegionalMaterials) => void
interface RegionalDesign {
  id: string
  biome: IslandBiome
  name: string
  site: PrefabSite
  profile: PrefabProfile
  furnishing: number
  roof?: number
}

export function defineRegionalSite({ id, biome, name, site, profile, furnishing, roof }: RegionalDesign, shape: RegionalShape) {
  return definePrefab({ id: `regional-${id}`, name, family: 'regional', site, profile, landmark: true, trimOffset: 0 },
    p => {
      shape(p, { accent: regionalBlockIds[biome], furnishing, roof })
      p.describe('Grundriss', `${p.maxX - p.minX + 1} × ${p.maxZ - p.minZ + 1} Blöcke`)
    })
}
