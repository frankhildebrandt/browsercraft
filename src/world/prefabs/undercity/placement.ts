import { chunkOf, columnKey, UNDERCITY_GENERATOR_VERSION, type Vec3 } from '../../grid'
import { hashAt } from '../../noise'
import type { Terrain } from '../../terrain'
import type { VoxelBrush } from '../voxel-brush'
import { IslandPrefab } from '../island/island-prefab'
import { prefabPalette } from '../island/palette'
import { undercity } from './city'

type Volume = readonly [Vec3, Vec3, number]

/** Preserve authored write order while indexing only the chambers and tunnels in each chunk. */
export class BuriedCity {
  private readonly columns = new Map<string, Volume[]>()

  constructor(readonly prefab: IslandPrefab) {
    const { volumes } = prefab.landmarkData()
    for (let i = 0; i < volumes.length; i += 7) {
      const [x, y, z, ex, ey, ez, id] = volumes.subarray(i, i + 7)
      const box: Volume = [[x, y, z], [ex, ey, ez], id]
      for (let cz = chunkOf(z); cz <= chunkOf(ez); cz++) for (let cx = chunkOf(x); cx <= chunkOf(ex); cx++) {
        const key = columnKey(cx, cz)
        const list = this.columns.get(key)
        if (list) list.push(box)
        else this.columns.set(key, [box])
      }
    }
  }

  stamp(brush: VoxelBrush, cx: number, cz: number) {
    for (const [a, b, block] of this.columns.get(columnKey(cx, cz)) ?? []) brush.fill(a, b, block)
  }
}

function clearSite(t: Terrain, x: number, z: number, y: number) {
  if (t.reservesDock(x - 16, x + 16, z - 16, z + 16) || t.nearbySurfacePrefabs(x, z, 16).size) return false
  if (t.reservesTrail({ minX: x - 15, maxX: x + 15, minZ: z - 15, maxZ: z + 15 })) return false
  for (let cz = chunkOf(z - 15); cz <= chunkOf(z + 15); cz++) for (let cx = chunkOf(x - 15); cx <= chunkOf(x + 15); cx++) {
    if (t.metro?.has(cx, cz)) return false
  }
  for (let dz = -15; dz <= 15; dz += 5) for (let dx = -15; dx <= 15; dx += 5) {
    const surface = t.surface(x + dx, z + dz)
    if (Math.abs(surface - y) > 2 || surface <= t.waterlineAt(x + dx, z + dz) ||
      t.forbiddenPrefabGround(x + dx, z + dz, surface)) return false
  }
  // Reject offshore chasms where even the buried city roof would protrude from the seabed.
  for (let dz = -176; dz <= 176; dz += 16) for (let dx = -176; dx <= 176; dx += 16) {
    if (t.surface(x + dx, z + dz) < -46) return false
  }
  return true
}

export function planBuriedCity(t: Terrain, seed: number) {
  if (t.version < UNDERCITY_GENERATOR_VERSION || t.biome !== 'nebelkrone' ||
    (t.discoveryDensity !== 'normal' && t.discoveryDensity !== 'reich') ||
    Math.min(t.width, t.depth) < 512 || (t.discoveryDensity !== 'reich' && hashAt(0, 4861, 0, seed) > .45)) return
  const margin = 178
  for (let i = 0; i < 160; i++) {
    const x = t.minX + margin + Math.floor(hashAt(i, 4862, 0, seed) * (t.width - margin * 2))
    const z = t.minZ + margin + Math.floor(hashAt(i, 4863, 0, seed) * (t.depth - margin * 2))
    const y = t.surface(x, z)
    if (Math.hypot(x, z) < 36 || y <= t.waterlineAt(x, z) || !clearSite(t, x, z, y)) continue
    const p = new IslandPrefab(undercity, [x, y, z], seed, prefabPalette(t.biome, undercity, 0),
      (px, pz) => t.surface(px, pz))
    const ground = p.ground(0, 15)
    if (Math.abs(ground) <= 1) return new BuriedCity(p)
  }
}
