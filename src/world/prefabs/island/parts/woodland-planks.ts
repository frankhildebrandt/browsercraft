import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'
import { pairedSteps } from './entrance-steps'

interface WoodlandPlanks {
  halfLength: number
  halfWidth: number
  center: (z: number) => number
  supported: (z: number) => boolean
  rails: readonly number[]
  weathered: boolean
}

/** Carry the planks on dry abutments or intermittent piers and join both ends to the ground. */
export function woodlandPlanks(p: PrefabBuilder, { halfLength: l, halfWidth: w, center, supported, rails,
  weathered }: WoodlandPlanks) {
  const { beam, wood } = p.palette
  const patch = wood === Block.LarchBoards ? Block.Boards : Block.LarchBoards
  for (let z = -l; z <= l; z++) {
    const x = center(z)
    p.box(x - w, 0, z, x + w, 0, z, wood)
    p.box(x - w, 1, z, x + w, 2, z, Block.Air)
    if (supported(z)) for (const side of [-w, w]) p.post(x + side, -1, z, beam)
    if (weathered && z % 3 === 0) p.cell(x + w, 0, z, patch)
    if (Math.abs(z) < l) for (const side of rails) {
      const handrail = x + side * w
      if (handrail !== 0) p.cell(handrail, 1, z, Block.RidgeHandrail)
    }
  }
  const approach = { footing: p.palette.stone, tread: Block.OakStairs, reach: 10 }
  p.place(pairedSteps, [center(l), 0, l], approach)
  p.place(pairedSteps, [center(-l), 0, -l], approach, 2)
}
