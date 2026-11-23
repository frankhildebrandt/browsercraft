import { SIZE, insideIsland, localOf } from '../grid'
import type { BlockReader } from '../grid'
import { CAVE_LIGHT_REACH, caveDaylight } from '../cave-daylight'
import { ColumnSkylight, oceanSkylight, skyExposure, unloadedSkylight } from '../skylight'
import type { SkyColumn } from '../skylight'
import { isWater } from '../water-level'
import { meshColumnAt } from './neighborhood'
import type { MeshColumn, NeighborData } from './neighborhood'
import type { SurfaceMesh } from './surface-buffer'

const BORDER = CAVE_LIGHT_REACH + 1
const PROFILE_SIDE = SIZE + 2 * BORDER
const profileIndex = (x: number, z: number) => x + BORDER + (z + BORDER) * PROFILE_SIDE

/** Reuse one sky profile per horizontal cell for all of the visible faces in a column. */
export class MeshSkylight {
  private readonly profiles = new Map<number, SkyColumn>()
  private readonly columns = new Map<MeshColumn, ColumnSkylight>()
  private readonly waterCorners = new Map<number, number>()
  private readonly caveLight = new Map<number, number>()

  constructor(private readonly data: MeshColumn, private readonly neighbors: NeighborData,
    private readonly cx: number, private readonly cz: number, private readonly width: number,
    private readonly read: BlockReader, private readonly depth = width) {}

  private profile = (x: number, z: number) => {
    const key = profileIndex(x, z)
    const cached = this.profiles.get(key)
    if (cached) return cached
    if (!insideIsland(this.cx * SIZE + x, this.cz * SIZE + z, this.width, this.depth)) return oceanSkylight
    const source = meshColumnAt(this.data, this.neighbors, x, z)
    if (!source) return unloadedSkylight
    let column = this.columns.get(source)
    if (!column) this.columns.set(source, column = new ColumnSkylight(source))
    const profile = column.at(localOf(x), localOf(z))
    this.profiles.set(key, profile)
    return profile
  }

  private exposure(x: number, y: number, z: number) {
    const direct = skyExposure(this.profile(x, z), y)
    if (direct > 0) return direct
    const key = profileIndex(x, z) + Math.floor(y) * PROFILE_SIDE ** 2
    let diffuse = this.caveLight.get(key)
    if (diffuse === undefined) {
      diffuse = caveDaylight(this.read, this.profile, x, y, z)
      this.caveLight.set(key, diffuse)
    }
    return diffuse
  }

  /** Identical surface corners receive the same light on either side of an ice edge. */
  private waterCornerLight(x: number, height: number, z: number) {
    const y = Math.ceil(height) - 1
    const stride = SIZE + 1
    const key = x + z * stride + y * stride * stride
    const cached = this.waterCorners.get(key)
    if (cached !== undefined) return cached
    let total = 0, wet = 0
    for (let dz = -1; dz <= 0; dz++) {
      for (let dx = -1; dx <= 0; dx++) {
        if (!isWater(this.read(x + dx, y, z + dz))) continue
        total += this.exposure(x + dx, height, z + dz)
        wet++
      }
    }
    const light = wet ? Math.round(total / wet * 255) : 0
    this.waterCorners.set(key, light)
    return light
  }

  /** Sample solids from their visible side and water from the liquid feeding the face. */
  shade(mesh: SurfaceMesh | undefined, base: number, liquid = false) {
    if (!mesh) return
    const { positions, normals, indices } = mesh
    const light = new Uint8Array(positions.length / 3)
    const inset = liquid ? -.002 : .002
    for (let offset = 0; offset < indices.length; offset += 3) {
      const a = indices[offset] * 3, b = indices[offset + 1] * 3, c = indices[offset + 2] * 3
      if (liquid && normals[a + 1] === 1) continue
      const x = Math.floor((positions[a] + positions[b] + positions[c]) / 3 + normals[a] * inset)
      const y = base + (positions[a + 1] + positions[b + 1] + positions[c + 1]) / 3 + normals[a + 1] * .002
      const z = Math.floor((positions[a + 2] + positions[b + 2] + positions[c + 2]) / 3 + normals[a + 2] * inset)
      const intensity = Math.round(this.exposure(x, y, z) * 255)
      light[indices[offset]] = light[indices[offset + 1]] = light[indices[offset + 2]] = intensity
    }
    if (liquid) {
      for (let i = 0; i < positions.length; i += 3) {
        if (normals[i + 1] !== 1) continue
        const x = positions[i], y = base + positions[i + 1], z = positions[i + 2]
        light[i / 3] = Number.isInteger(x) ? this.waterCornerLight(x, y, z) :
          Math.round(this.exposure(Math.floor(x), y, Math.floor(z)) * 255)
      }
    }
    mesh.skylight = light
    return mesh
  }
}
