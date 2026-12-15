import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { coneFoot, RADIUS, ringOf } from './roof'

/** Height of the two ropes on their way from the drum to the sheaves, and their distance from the axis. */
export const ROPE = { y: 7, x: 1 } as const

/** Stand the horse track on a round stone base that reaches the ground, with worn earth where the horses walk. */
export function trackFloor(p: PrefabBuilder) {
  for (let x = -RADIUS; x <= RADIUS; x++) for (let z = -RADIUS; z <= RADIUS; z++) {
    const ring = ringOf(x, z)
    if (ring > RADIUS) continue
    p.post(x, 0, z, B.Shale)
    p.cell(x, 0, z, ring === RADIUS || ring <= 1 ? B.CutStone : ring >= 5 ? B.Earth : B.TarredTimber)
  }
}

/**
 * The machine itself: an upright shaft from the stone block to the peak, the rope basket on its arms, and the long
 * bar the horses pulled. The outer rings of the track stay clear for walking around it.
 */
export function ropeWhim(p: PrefabBuilder) {
  p.box(0, 1, 0, 0, coneFoot(0, 0) - 1, 0, B.CedarLog)
  // Open arms carry the basket from below, so the rope shows from the track. A disc closes it above.
  for (const [dx, dz] of [[1, 0], [0, 1]]) p.box(-2 * dx, ROPE.y - 2, -2 * dz, 2 * dx, ROPE.y - 2, 2 * dz, B.CedarLog)
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if ((x || z) && ringOf(x, z) <= 2) p.cell(x, ROPE.y + 1, z, B.CedarBoards)
  for (let y = ROPE.y - 1; y <= ROPE.y; y++) {
    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) if (x || z) p.cell(x, y, z, B.RootWicker)
  }
  p.box(-5, 2, 0, 5, 2, 0, B.CedarLog)
  for (const x of [-5, 5]) p.cell(x, 1, 0, B.OakFence)
  // Braces carry the bar from the shaft.
  for (const x of [-1, 1]) p.cell(x, 3, 0, B.CedarLog)
  for (const x of [-3, 3]) for (const z of [-3, 3]) p.cell(x, coneFoot(x, z) - 1, z, B.HangingLantern)
  p.workspot('hammer', 0, 2, [0, 0], 1)
  stable(p)
}

/** Fodder, water and harness stand under the low edge of the roof, outside the path of the horses. */
function stable(p: PrefabBuilder) {
  for (const [x, z] of [[-7, -2], [-7, -1], [-7, 0]]) p.cell(x, 1, z, B.HayBale)
  p.cell(-7, 2, -1, B.HayBale)
  for (const z of [1, 2]) p.cell(-7, 1, z, B.StonePlanter)
  for (const [x, z] of [[7, -1], [7, 0]]) p.cell(x, 1, z, B.FreightCrate)
  p.cell(7, 1, 1, B.RopeCoil)
  p.cell(7, 1, 2, B.CeramicJug)
}
