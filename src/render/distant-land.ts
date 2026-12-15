import { regionGroup } from 'slop3.js/three/regions'
import { BufferAttribute } from 'three'
import type { Material } from 'three'
import type { TerrainOverview } from '../world/terrain-overview'

/** Allow for the three-block drop applied by the overview transition shader. */
export function distantLand(data: TerrainOverview, material: Material) {
  return regionGroup(data, {
    position: new BufferAttribute(data.positions, 3),
    normal: new BufferAttribute(data.normals, 3),
    snowRetention: new BufferAttribute(data.snowRetention, 1, true),
    color: new BufferAttribute(data.colors, 3, true),
  }, material, 3)
}
