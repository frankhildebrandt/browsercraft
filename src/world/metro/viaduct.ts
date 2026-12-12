import { Block } from '../block-ids'
import type { VoxelBrush } from '../prefabs/voxel-brush'
import type { Terrain } from '../terrain'
import type { Vec3 } from '../grid'
import { inStarterClearing } from './clearing'

/** Carry the span on a spread footing keyed into each submerged seabed column. */
function stampWaterPier(brush: VoxelBrush, terrain: Terrain, [x, rail, z]: Vec3, axis: 0 | 1, ground: number, wall: number) {
  const at = (u: number, y: number, v: number): Vec3 => axis === 0 ? [x + u, y, z + v] : [x + v, y, z + u]
  const base = ground + 3
  for (let u = -1; u <= 2; u++) for (let v = -2; v <= 2; v++) {
    const [px, , pz] = at(u, 0, v)
    if (px < brush.minX || px > brush.maxX || pz < brush.minZ || pz > brush.maxZ) continue
    const bed = terrain.surface(px, pz)
    brush.fill([px, Math.min(bed, base), pz], [px, base, pz], Block.BasaltBricks)
  }
  brush.fill(at(0, base, -1), at(1, rail - 4, 1), wall)
  brush.fill(at(-1, rail - 3, -2), at(2, rail - 3, 2), Block.GraniteAshlar)
}

/** Place a pier and its crosshead under the deck, keeping existing pedestrian routes open. */
export function stampViaductPier(brush: VoxelBrush, terrain: Terrain, at: Vec3, axis: 0 | 1, wall: number) {
  const [x, rail, z] = at
  if (inStarterClearing(terrain, x, z)) return
  const ground = terrain.surface(x, z), base = ground + 1
  if (base >= rail - 2) return
  const sea = terrain.waterlineAt(x, z)
  const inWater = sea - ground >= 4 && rail >= sea + 3
  if (inWater && (axis === 0 ? x : z) % 32 !== 0) return
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    if (terrain.dockTrailAt(x + dx, z + dz) !== undefined) return
  }
  if (inWater) return stampWaterPier(brush, terrain, at, axis, ground, wall)
  brush.fill([x, base, z], [x, rail - 3, z], wall)
  if (rail - base >= 6) {
    const dx = Number(axis === 1), dz = Number(axis === 0)
    brush.fill([x - dx, rail - 3, z - dz], [x + dx, rail - 3, z + dz], Block.GraniteAshlar)
  }
}
