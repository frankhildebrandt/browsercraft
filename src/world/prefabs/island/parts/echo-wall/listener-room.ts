import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { MIRROR, PLAN, along, rearAt, type EchoPlan } from './layout'

/** The room of the listener in the double bay: struts for side walls, a canvas stretched over it as a roof. */
export function listenerRoom(p: PrefabBuilder, plan: EchoPlan) {
  const { bay } = MIRROR, inner = bay - 1
  const z0 = rearAt(0) + 1, wall = PLAN.back
  const box = (u0: number, y0: number, za: number, u1: number, y1: number, zb: number, block: number) =>
    p.box(along(plan, u0), y0, za, along(plan, u1), y1, zb, block)
  box(-inner, 0, z0, inner, 0, wall - 1, B.AcaciaParquet)
  box(-bay, 1, wall, bay, 3, wall, B.Limewash)
  for (let z = z0; z <= wall; z++) {
    const y = 4 + wall - z
    box(-inner, y, z, inner, y, z, B.CanvasRoof + (p.rotation + 2) % 4)
    if (z < wall) box(-inner, y - 1, z, inner, y - 1, z, B.CanvasLinen)
  }
  for (const side of [-1, 1]) box(side * bay, 1, wall - 1, side * bay, 2, wall - 1, B.Air)
  const pane = B.WhiteCasement + p.rotation % 2
  for (const u of [-2, 0, 2]) box(u, 2, wall, u, 2, wall, pane)

  // Her bed and table stand against the wall, where the plaster still hums after a call.
  p.bed(along(plan, 3), 1, z0, plan.side > 0 ? 1 : 3)
  box(1, 1, z0, 1, 1, z0, B.Bookcase)
  box(1, 2, z0, 1, 2, z0, B.SaltLantern)
  box(-3, 1, z0, -3, 1, z0, B.DiningTable)
  box(-3, 2, z0, -3, 2, z0, B.CeramicJug)
  box(-2, 1, z0, -2, 1, z0, B.WoodenSeat)
  // The kettle she listens to when the wind carries sand.
  box(-1, 1, z0, -1, 1, z0, B.Furnace)
  box(-1, 2, z0, -1, 2, z0, B.CeramicJug)
  box(-2, 1, z0 + 1, 2, 1, z0 + 1, B.BlueCarpet)
  box(0, 4, z0 + 1, 0, 4, z0 + 1, B.HangingLantern)
  // Water jars in the shade of the next bay.
  for (const u of [bay + 1, bay + 2]) box(u, 1, rearAt(u) + 1, u, 1, rearAt(u) + 1, B.CeramicJug)
  p.workspot('water', along(plan, bay + 1), rearAt(bay + 1) + 3, [along(plan, bay + 1), rearAt(bay + 1) + 1], 1)
}
