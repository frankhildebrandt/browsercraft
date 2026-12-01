import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { joinLanding, landwardJoin } from '../stone-landing'

/** Carry the landward plank walk across the shallows to a dry, two-lane stair landing. */
export function organFootbridge(p: IslandPrefab, depth: number) {
  for (let z = -depth - 1; z >= -depth - 28; z--) {
    const landing = landwardJoin(p, 0, z, 1)
    if (landing) {
      joinLanding(p, 0, z, 1, landing, B.SlateAshlarStairs, B.CedarBoards)
      return
    }
    p.box(-1, 1, z - 1, 2, 1, z, B.CedarBoards)
    for (const x of [-1, 2]) {
      p.cell(x, 2, z - 1, B.RidgeHandrail)
      if (z % 4 === 0) p.post(x, 2, z, B.TarredTimber)
    }
  }
}

/** Open grated wave inlets between stepped limestone cheeks at the seaward edge. */
export function waveIntakes(p: IslandPrefab, span: number, depth: number) {
  for (let x = -span; x <= span; x += 4) {
    for (let step = 0; step < 3; step++) {
      const z = depth + 2 + step
      p.post(x, -step, z, B.TideLimestone)
      p.cell(x, 1 - step, z, B.LimestoneStairs + (p.rotation + 2) % 4)
      p.box(x + 1, -1, z, x + 2, -1, z, B.CopperGrille)
    }
    p.cell(x, 2, depth + 1, B.BronzeMedallion)
  }
  p.workspot('watch', span - 3, depth + 1, [span - 3, depth + 5], 2)
}
