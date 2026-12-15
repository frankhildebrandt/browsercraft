import { meshLight } from 'slop3.js/lighting/mesh'
import { SkyCache } from 'slop3.js/lighting/sky-cache'
import { SIZE, insideIsland, localOf } from '../grid'
import type { BlockReader } from '../grid'
import { CAVE_LIGHT_REACH, caveDaylight } from '../cave-daylight'
import { ColumnSkylight, oceanSkylight, skyExposure, unloadedSkylight } from '../skylight'
import type { SkyColumn } from '../skylight'
import { isWater } from '../water-level'
import { meshColumnAt } from './neighborhood'
import type { MeshColumn, NeighborData } from './neighborhood'
import type { SurfaceMesh } from './surface-buffer'

/** Resolve game columns only when a visible face needs their light. */
export class MeshSkylight {
  private readonly sky: SkyCache<SkyColumn>
  private readonly columns = new Map<MeshColumn, ColumnSkylight>()

  constructor(private readonly data: MeshColumn, private readonly neighbors: NeighborData,
    private readonly cx: number, private readonly cz: number, private readonly width: number,
    read: BlockReader, private readonly depth = width) {
    this.sky = new SkyCache({
      size: SIZE, border: CAVE_LIGHT_REACH + 1,
      profile: (x, z) => this.profile(x, z), direct: skyExposure,
      diffuse: (profile, x, y, z) => caveDaylight(read, profile, x, y, z),
      wet: (x, y, z) => isWater(read(x, y, z)),
    })
  }

  private profile(x: number, z: number) {
    if (!insideIsland(this.cx * SIZE + x, this.cz * SIZE + z, this.width, this.depth)) return oceanSkylight
    const source = meshColumnAt(this.data, this.neighbors, x, z)
    if (!source) return unloadedSkylight
    let column = this.columns.get(source)
    if (!column) this.columns.set(source, column = new ColumnSkylight(source))
    return column.at(localOf(x), localOf(z))
  }

  shade<T extends SurfaceMesh>(mesh: T | undefined, base: number, liquid = false) {
    if (!mesh) return
    mesh.skylight = meshLight(mesh, base, this.sky, liquid)
    return mesh
  }
}
