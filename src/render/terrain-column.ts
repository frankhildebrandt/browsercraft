import { StreamColumn } from 'slop3.js/three/column'
import { SIZE } from '../world/grid'
import type { SectionMesh } from '../world/mesher'

/** Convert chunk coordinates and flag layers whose machinery changes between frames. */
export class TerrainColumn extends StreamColumn {
  constructor(x: number, z: number) { super(x * SIZE, z * SIZE) }

  addLayer(section: SectionMesh) {
    return this.createLayer(section.y, Boolean(section.millDrives || section.linerWorks))
  }
}
