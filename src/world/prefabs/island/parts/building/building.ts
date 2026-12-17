import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { interior } from './interior'
import { buildingPlan, type BuildingOptions, type BuildingPlan } from './plan'
import { roofline } from './roofline'
import { shell } from './shell'
import { storeys } from './storeys'

function approach(p: IslandPrefab, { w, l, facade, trim, approachStair }: BuildingPlan) {
  const width = facade === 'Arkaden' || facade === 'Werkstatttore' ? 2 : 1
  const stair = approachStair + (p.rotation + 2) % 4
  for (let step = 0; step <= 5; step++) {
    const z = l + 1 + step
    if (p.ground(0, z) >= -step) {
      if (p.ground(0, z) <= 1 - step) p.access(0, z)
      break
    }
    for (let x = -width; x <= width; x++) {
      p.post(x, -step - 1, z, trim)
      p.cell(x, -step, z, stair)
    }
  }
  for (const sign of [-1, 1]) {
    const x = sign * Math.min(w - 1, width + 2)
    p.post(x, 0, l + 1, trim)
    p.cell(x, 1, l + 1, facade === 'Werkstatttore' ? Block.FreightCrate : Block.StonePlanter)
    if (facade !== 'Werkstatttore') p.cell(x, 2, l + 1, p.palette.growth)
  }
}

/** Compose a grounded, traversable building from a repeatable construction plan. */
export function building(p: IslandPrefab, options: BuildingOptions): BuildingPlan {
  const plan = buildingPlan(p, options)
  const { w, l, floor, storey, floors } = plan
  p.foundation(w, l, p.palette.stone, -1)
  p.box(-w, 0, -l, w, 0, l, floor)
  p.box(-w + 1, 1, -l + 1, w - 1, 4, l - 1, Block.Air)
  p.place(shell, [0, 0, 0], plan)
  p.place(roofline, [0, storey * floors + (plan.roof === 'Dachgarten' ? 0 : 1), 0], plan)
  p.place(interior, [0, 0, 0], plan)
  p.place(storeys, [0, 0, 0], plan)
  approach(p, { ...plan, l: l + (options.forecourtDepth ?? 0) })
  return plan
}
