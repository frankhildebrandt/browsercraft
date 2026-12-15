import { Mesh, type Group } from 'three'
import { SectionView } from 'slop3.js/three/section-view'
import { TerrainGeometry } from 'slop3.js/three/terrain-geometry'
import type { SurfaceMesh } from '../world/mesher'
import type { LandSection } from './native-terrain/terrain'
import { hideBelowMirror } from './reflection'
import { TerrainColumn } from './terrain-column'

/** Keep land surfaces across renderer changes and restore the mirror cutoff on fallback. */
export class LandSections extends SectionView<LandSection> {
  constructor(style: (mesh: Mesh) => void) {
    super({
      create: section => new Mesh(new TerrainGeometry(section.surface)),
      column: node => node instanceof TerrainColumn,
      restored: hideBelowMirror, style,
    })
  }

  add(column: TerrainColumn, layer: Group, surface: SurfaceMesh) {
    const { x, z } = column.position
    this.register(layer, { surface, x, y: layer.position.y, z })
  }
}
