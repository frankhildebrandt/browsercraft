import { Group } from 'three'
import { SIZE } from '../world/grid'
import type { SectionMesh } from '../world/mesher'
import type { DetailRange } from './detail-range'

/** A streamed column stays at fixed world coordinates until it is replaced. */
export class TerrainColumn extends Group {
  private animated = false

  constructor(x: number, z: number) {
    super()
    this.position.set(x * SIZE, 0, z * SIZE)
  }

  addLayer(section: SectionMesh) {
    const layer = new Group()
    layer.position.y = section.y
    layer.visible = this.visible
    this.add(layer)
    this.animated ||= Boolean(section.millDrives || section.linerWorks)
    this.matrixWorldNeedsUpdate = true
    return layer
  }

  /** Keep distant columns loaded but outside all camera traversals. Attach them again when a layer enters range. */
  updateVisibility(range: DetailRange, terrain: Group) {
    const { x, z } = this.position
    if (!this.visible && !range.intersectsColumn(x, z)) return
    let visible = false
    for (const layer of this.children) {
      layer.visible = range.intersects(x, layer.position.y, z)
      visible ||= layer.visible
    }
    this.visible = visible
    if (visible && !this.parent) terrain.add(this)
    else if (!visible && this.parent) terrain.remove(this)
  }

  /** Only new layers and moving machinery need another traversal when the scene updates for each camera. */
  override updateMatrixWorld(force?: boolean) {
    if (this.matrixWorldNeedsUpdate || this.animated) super.updateMatrixWorld(force)
  }
}
