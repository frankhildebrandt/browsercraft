import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import type { PrefabBuilder } from '../../prefab-builder'

export interface RegionalMaterials {
  accent: number
  furnishing: number
  roof?: number
}

/** Provide a stepped approach to a raised floor, following the ground if it rises. */
export function approach(p: IslandPrefab, start: number, elevation = 0, x = 0) {
  const limit = start + 6
  for (let z = start; z <= limit; z++) {
    const y = elevation - (z - start)
    if (p.ground(x, z) >= y && p.ground(x + 1, z) >= y) {
      for (const lane of [x, x + 1]) if (p.ground(lane, z) <= y + 1) p.access(lane, z)
      break
    }
    for (const dx of [x, x + 1]) {
      if (p.ground(dx, z) >= y) continue
      p.post(dx, y - 1, z, p.palette.stone)
      p.cell(dx, y, z, Block.StoneStairs + (p.rotation + 2) % 4)
    }
  }
}

/** Connect roof courses for solid voxel silhouettes, with an open interior underneath. */
export function regionalRoof(p: PrefabBuilder, { width, length, eaves, rise, tile }: {
  width: number; length: number; eaves: number; rise: number; tile: number
}) {
  for (let x = -width; x <= width; x++) {
    const y = eaves + Math.floor((width - Math.abs(x)) * rise)
    const outsideY = eaves + Math.floor((width - Math.min(width, Math.abs(x) + 1)) * rise)
    p.box(x, outsideY, -length, x, y, length, tile)
  }
}

export function railing(p: PrefabBuilder, { minX, maxX, minZ, maxZ, y, fence = Block.OakFence }: {
  minX: number; maxX: number; minZ: number; maxZ: number; y: number; fence?: number
}) {
  p.box(minX, y, minZ, minX, y, maxZ, fence)
  p.box(maxX, y, minZ, maxX, y, maxZ, fence)
  p.box(minX, y, minZ, maxX, y, minZ, fence)
}
