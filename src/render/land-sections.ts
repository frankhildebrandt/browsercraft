import { Mesh } from 'three'
import type { Group, Object3D } from 'three'
import type { SurfaceMesh } from '../world/mesher'
import type { LandSection } from './native-terrain/terrain'
import { hideBelowMirror } from './reflection'
import { TerrainColumn } from './terrain-column'
import { TerrainGeometry } from './terrain-geometry'

interface Entry { section: LandSection; mesh?: Mesh }
interface NativeTerrain { remove(section: LandSection): void }

/** Keep the original surface for each loaded layer. Only the active renderer owns its drawable geometry. */
export class LandSections {
  readonly visible: LandSection[] = []
  private readonly entries = new Map<Object3D, Entry>()
  private native?: NativeTerrain

  constructor(private readonly style: (mesh: Mesh) => void) {}

  add(column: TerrainColumn, layer: Group, surface: SurfaceMesh) {
    const { x, z } = column.position
    const entry = { section: { surface, x, y: layer.position.y, z } }
    this.entries.set(layer, entry)
    if (!this.native) this.attach(layer, entry)
  }

  remove(layer: Object3D) {
    const entry = this.entries.get(layer)
    if (!entry) return
    this.entries.delete(layer)
    this.detach(entry)
    this.native?.remove(entry.section)
    this.visible.length = 0
  }

  /** Switch existing sections only after the new renderer is ready. Future sections follow the same path. */
  setNative(native?: NativeTerrain) {
    if (this.native === native) return
    this.native = native
    this.visible.length = 0
    for (const [layer, entry] of this.entries) {
      if (native) this.detach(entry)
      else {
        this.attach(layer, entry)
        hideBelowMirror(layer)
        layer.updateMatrixWorld(true)
      }
    }
  }

  restyle() {
    if (this.native) return
    for (const { mesh } of this.entries.values()) if (mesh) this.style(mesh)
  }

  /** Reuse one ordered list for all camera passes, excluding unloaded and out-of-range layers. */
  refresh(terrain: Group) {
    let count = 0
    if (terrain.visible) for (const column of terrain.children) {
      if (!column.visible || !(column instanceof TerrainColumn)) continue
      for (const layer of column.children) {
        if (!layer.visible) continue
        const entry = this.entries.get(layer)
        if (entry) this.visible[count++] = entry.section
      }
    }
    this.visible.length = count
  }

  private attach(layer: Object3D, entry: Entry) {
    const mesh = new Mesh(new TerrainGeometry(entry.section.surface))
    this.style(mesh)
    layer.add(mesh)
    entry.mesh = mesh
  }

  private detach(entry: Entry) {
    if (!entry.mesh) return
    entry.mesh.removeFromParent()
    entry.mesh.geometry.dispose()
    entry.mesh = undefined
  }
}
