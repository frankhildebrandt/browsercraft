import { Block as B } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'

/** Follow the terrain from a raised porch until the last step meets the ground. */
export function entranceSteps(p: PrefabBuilder, { width }: { width: 1 | 2 }) {
  for (let step = 1; step <= 10; step++) {
    if (p.ground(0, step) >= -step) {
      if (p.ground(0, step) === -step || p.ground(0, step) === 1 - step) p.access(0, step)
      return
    }
    for (let x = 0; x < width; x++) p.post(x, -step, step, p.palette.wood)
  }
}

/** Set the first tread into the terrace and stop where the middle lane meets the terrain. */
export function sandstoneApproach(p: PrefabBuilder, front: number) {
  for (let drop = 0; drop <= 8; drop++) {
    const z = front + drop
    const ground = p.ground(0, z)
    if (ground >= -drop) {
      if (ground === -drop) p.access(0, z)
      return
    }
    for (const x of [-1, 0, 1]) p.post(x, -drop - 1, z, B.SandstoneAshlar)
    p.box(-1, -drop, z, 1, -drop, z, B.SandstoneAshlarStairs + (p.rotation + 2) % 4)
    p.box(-1, 1 - drop, z, 1, 3 - drop, z, B.Air)
  }
}

/**
 * Lead stone treads down from a level forecourt edge at local `start` until the middle lane meets the terrain.
 * `half` widens the flight symmetrically around the axis.
 */
export function stoneApproach(p: PrefabBuilder, start: number,
  { tread = B.StoneStairs as number, footing = B.CutStone as number, half = 1 } = {}) {
  const stair = tread + (p.rotation + 2) % 4
  for (let drop = 0; drop <= 8; drop++) {
    const z = start + drop
    const ground = p.ground(0, z)
    if (ground >= -drop) {
      if (ground <= 1 - drop) p.access(0, z)
      return
    }
    for (let x = -half; x <= half; x++) p.post(x, -drop - 1, z, footing)
    p.box(-half, -drop, z, half, -drop, z, stair)
    p.box(-half, 1 - drop, z, half, 3 - drop, z, B.Air)
  }
}
