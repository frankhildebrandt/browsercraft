import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { pairedSteps } from '../entrance-steps'

export interface RegionalMaterials {
  accent: number
  furnishing: number
  roof?: number
}

/** Provide a stepped approach to a raised floor, following the ground if it rises. */
export function approach(p: PrefabBuilder, start: number, elevation = 0, x = 0) {
  p.place(pairedSteps, [x, elevation, start - 1], { footing: p.palette.stone, tread: Block.StoneStairs, reach: 7 })
}

export function railing(p: PrefabBuilder, { minX, maxX, minZ, maxZ, y, fence = Block.OakFence }: {
  minX: number; maxX: number; minZ: number; maxZ: number; y: number; fence?: number
}) {
  p.box(minX, y, minZ, minX, y, maxZ, fence)
  p.box(maxX, y, minZ, maxX, y, maxZ, fence)
  p.box(minX, y, minZ, maxX, y, minZ, fence)
}
