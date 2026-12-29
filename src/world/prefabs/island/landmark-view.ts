import type { Vec3 } from '../../grid'
import type { IslandPrefab } from './island-prefab'
import type { PrefabDesign } from './prefab-design'
import type { PrefabPalette } from './prefab-builder'

/** Compass names of the four quarter turns a prefab can take, in rotation order. */
export const prefabBearings = ['Süd', 'West', 'Nord', 'Ost'] as const

type LandmarkBase = Pick<IslandPrefab, 'x' | 'y' | 'z' | 'seed' | 'minX' | 'maxX' | 'minY' | 'topY' | 'minZ' | 'maxZ' | 'configuration' | 'bearing'> & {
  design: Pick<PrefabDesign, 'id' | 'name' | 'lore' | 'landmark' | 'underground'>
  palette: Pick<PrefabPalette, 'stone'>
}

export type LandmarkView = LandmarkBase & Pick<IslandPrefab, 'contains' | 'writtenBlock'>
export type LandmarkData = LandmarkBase & { volumes: Int32Array<ArrayBuffer> }

/** Read the original prefab footprint without running placement or building it again. */
export function surveyedLandmark({ volumes, ...view }: LandmarkData): LandmarkView {
  return {
    ...view,
    contains([x, y, z]: Vec3) {
      return x >= view.minX && x < view.maxX + 1 && z >= view.minZ && z < view.maxZ + 1 &&
        y >= view.minY && y <= view.topY + 1 &&
        (!view.design.underground || this.writtenBlock([Math.floor(x), Math.floor(y), Math.floor(z)]) !== undefined)
    },
    writtenBlock: ([x, y, z]: Vec3) => {
      for (let i = volumes.length - 7; i >= 0; i -= 7) {
        if (x >= volumes[i] && x <= volumes[i + 3] && y >= volumes[i + 1] && y <= volumes[i + 4] &&
            z >= volumes[i + 2] && z <= volumes[i + 5]) return volumes[i + 6]
      }
    },
  }
}
