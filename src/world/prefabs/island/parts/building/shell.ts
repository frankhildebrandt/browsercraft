import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import type { BuildingPlan } from './plan'

export function streetWindow(p: PrefabBuilder, block: number, side = 0) { return block + (p.rotation + side) % 2 }

/** Use the same paired door states as a player-built door. */
function entrance(p: PrefabBuilder, plan: BuildingPlan) {
  const wide = plan.facade === 'Werkstatttore' || plan.facade === 'Arkaden'
  const { l, door, trim } = plan
  const positions = wide ? [-1, 0, 1] : [0]
  const facing = (2 + p.rotation) % 4
  for (const x of positions) {
    p.cell(x, 1, l, wide ? Block.Air : door.stateId(facing, false, false))
    p.cell(x, 2, l, wide ? Block.Air : door.stateId(facing, false, true))
    p.cell(x, 3, l, wide ? Block.Air : streetWindow(p, plan.window))
  }
  for (const x of wide ? [-2, 2] : [-1, 1]) p.box(x, 1, l, x, plan.storey - 1, l, trim)
  p.cell(0, plan.storey, l, plan.ornament)
  if (plan.ornament === Block.StuccoRosette) {
    p.box(-2, plan.storey, l + 1, -1, plan.storey, l + 1, Block.StuccoCornice)
    p.box(1, plan.storey, l + 1, 2, plan.storey, l + 1, Block.StuccoCornice)
  }
}

/** Repeat individual wall bays, preserving the orientation of windows and sills. */
function bay(p: PrefabBuilder, x: number, y: number, z: number, plan: BuildingPlan, side = 0, span = 1) {
  const dx = side ? 0 : span - 1, dz = side ? span - 1 : 0
  p.box(x, y + 1, z, x + dx, y + 1, z + dz, plan.trim)
  p.box(x, y + 2, z, x + dx, y + plan.storey - 1, z + dz, streetWindow(p, plan.window, side))
}

export function shell(p: PrefabBuilder, plan: BuildingPlan) {
  const { w, l, floors, storey, facade, wall, trim } = plan
  const top = floors * storey
  for (const z of [-l, l]) p.box(-w, 1, z, w, top, z, wall)
  for (const x of [-w, w]) p.box(x, 1, -l + 1, x, top, l - 1, wall)
  for (const x of [-w, w]) for (const z of [-l, l]) p.box(x, 1, z, x, top, z, trim)
  for (let floor = 0; floor < floors; floor++) {
    const base = floor * storey
    const span = facade === 'Glasfront' ? 3 : facade === 'Arkaden' || facade === 'Werkstatttore' ? 2 : 1
    for (const sign of [-1, 1]) {
      for (let x = -w + 2; x + span <= w - 1; x += span + 2) {
        if (sign > 0 && Math.abs(x + (span - 1) / 2) < 2.5) continue
        bay(p, x, base, sign * l, plan, 0, span)
        if (sign > 0 && floor > 0) p.box(x, base + 1, l + 1, x + span - 1, base + 1, l + 1, plan.sill)
      }
      for (let z = -l + 2; z + span <= l - 1; z += span + 2) bay(p, sign * w, base, z, plan, 1, span)
    }
    if (floor > 0 && facade !== 'Erker') bay(p, 0, base, l, plan)
    if (plan.striped || floor === floors - 1) {
      for (const z of [-l, l]) p.box(-w, base + storey, z, w, base + storey, z, trim)
      for (const x of [-w, w]) p.box(x, base + storey, -l, x, base + storey, l, trim)
    }
  }
  entrance(p, plan)
  if (facade === 'Erker') {
    for (let floor = 1; floor < floors; floor++) {
      const base = floor * storey
      p.box(-2, base, l, 2, base, l + 1, trim)
      for (const x of [-2, 2]) p.box(x, base + 1, l + 1, x, base + storey, l + 1, wall)
      bay(p, -1, base, l + 1, plan, 0, 3)
      p.box(-1, base + storey, l + 1, 1, base + storey, l + 1, trim)
      p.box(-1, base + 1, l, 1, base + storey - 1, l, Block.Air)
    }
  }
  if (facade === 'Loggia' && floors > 1) {
    p.box(-3, storey, l, 3, storey, l + 2, trim)
    p.box(-3, storey + 1, l + 2, 3, storey + 1, l + 2, Block.IronFence)
    for (const x of [-3, 3]) p.cell(x, storey + 1, l + 1, Block.IronFence)
    const facing = (2 + p.rotation) % 4
    p.cell(0, storey + 1, l, plan.door.stateId(facing, false, false))
    p.cell(0, storey + 2, l, plan.door.stateId(facing, false, true))
  }
}
