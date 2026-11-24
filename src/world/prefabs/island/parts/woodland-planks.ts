import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'

interface WoodlandPlanks {
  halfLength: number
  halfWidth: number
  center: (z: number) => number
  supported: (z: number) => boolean
  rails: readonly number[]
  weathered: boolean
}

/** Match the last tread to the terrain so the bridge can be reached without jumping. */
function bankSteps(p: PrefabBuilder) {
  const stair = Block.OakStairs + (p.rotation + 2) % 4
  for (let z = 1; z <= 10; z++) {
    const y = 1 - z
    if (p.ground(0, z) >= y && p.ground(1, z) >= y) {
      if (p.ground(0, z) <= y + 1) p.access(0, z)
      return
    }
    for (const x of [0, 1]) {
      if (p.ground(x, z) >= y) continue
      p.post(x, y - 1, z, p.palette.stone)
      p.cell(x, y, z, stair)
    }
  }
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
  p.place(bankSteps, [center(l) - 1, 0, l], undefined)
  p.place(bankSteps, [Math.max(0, center(-l)), 0, -l], undefined, 2)
}
