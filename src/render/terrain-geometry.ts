import { BufferAttribute } from 'three'
import { SurfaceGeometry } from 'slop3.js/three/surface-geometry'
import type { SurfaceMesh, WaterMesh } from '../world/mesher'

/** Extend the shared surface layout with terrain lighting and water simulation data. */
export class TerrainGeometry extends SurfaceGeometry {
  constructor(surface?: SurfaceMesh | WaterMesh) {
    super(surface)
    if (!surface) return
    if (surface.skylight) this.setAttribute('skylight', new BufferAttribute(surface.skylight, 1, true))
    if ('depth' in surface) {
      this.setAttribute('waterDepth', new BufferAttribute(surface.depth, 1))
      this.setAttribute('waterFlow', new BufferAttribute(surface.flow, 3))
      this.setAttribute('waterSwell', new BufferAttribute(surface.swell, 1, true))
    }
  }
}
